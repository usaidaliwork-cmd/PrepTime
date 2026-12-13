-- =====================================================================
-- Phase 2 / migration 2: Row Level Security for EVERY table.
--
-- Principles (PROJECT.md section 5):
--  * Students read only their own profile, attempts, attempt questions,
--    responses, topic stats and entitlements.
--  * Students never read question_keys. They read questions only when the
--    question is part of one of their own attempts (the test flow).
--  * Students cannot write attempts or responses directly. Starting a test,
--    saving answers and grading go through server code (Phase 5), which checks
--    ownership, time limits and input before writing.
--  * Only admins write questions, topics, templates and settings.
-- =====================================================================

-- ---------- Helper: is the current user an admin? --------------------
-- security definer so it can read profiles without recursing into RLS.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

-- ---------- Turn RLS on everywhere -----------------------------------
alter table public.profiles          enable row level security;
alter table public.exams             enable row level security;
alter table public.subjects          enable row level security;
alter table public.exam_subjects     enable row level security;
alter table public.topics            enable row level security;
alter table public.questions         enable row level security;
alter table public.question_keys     enable row level security;
alter table public.products          enable row level security;
alter table public.entitlements      enable row level security;
alter table public.test_templates    enable row level security;
alter table public.attempts          enable row level security;
alter table public.attempt_questions enable row level security;
alter table public.responses         enable row level security;
alter table public.user_topic_stats  enable row level security;
alter table public.settings          enable row level security;
alter table public.admin_audit_log   enable row level security;

-- ---------- Table privileges (defence in depth, on top of RLS) -------
-- We do not rely on Supabase's "grant API access to new tables automatically";
-- every grant is explicit here.
-- The server's service role (never sent to browsers) needs full access.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Logged-out visitors (anon) get no access except public catalogue data.
revoke all on all tables in schema public from anon;
grant select on public.exams, public.subjects, public.exam_subjects, public.topics,
                public.test_templates, public.products, public.settings to anon;

-- Logged-in users: read-only by default; writes only where listed below.
revoke all on all tables in schema public from authenticated;
grant select on all tables in schema public to authenticated;
-- Content tables writable by admins (RLS restricts the rows to admins).
grant insert, update, delete on public.exams, public.subjects, public.exam_subjects,
  public.topics, public.questions, public.question_keys, public.test_templates,
  public.settings, public.products, public.entitlements to authenticated;
grant insert on public.admin_audit_log to authenticated;
-- Students may change only these profile columns (never `role`).
grant update (full_name, avatar_path) on public.profiles to authenticated;

-- ---------- profiles -------------------------------------------------
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: admin reads all" on public.profiles
  for select to authenticated using ((select public.is_admin()));
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Role changes (promoting admins) are done with the service role or SQL editor,
-- and are logged by the app. A trigger makes sure nobody else can change `role`.
create function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user in ('authenticated', 'anon') then
    raise exception 'role can only be changed by the server';
  end if;
  return new;
end;
$$;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ---------- Catalogue: exams, subjects, topics, templates, products ---
create policy "exams: anyone reads active" on public.exams
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "exams: admin writes" on public.exams
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "subjects: anyone reads active" on public.subjects
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "subjects: admin writes" on public.subjects
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "exam_subjects: anyone reads" on public.exam_subjects
  for select to anon, authenticated using (true);
create policy "exam_subjects: admin writes" on public.exam_subjects
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "topics: anyone reads" on public.topics
  for select to anon, authenticated using (true);
create policy "topics: admin writes" on public.topics
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "templates: anyone reads published" on public.test_templates
  for select to anon, authenticated using (is_published or (select public.is_admin()));
create policy "templates: admin writes" on public.test_templates
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "products: anyone reads active" on public.products
  for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "products: admin writes" on public.products
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- questions: only through the test flow ---------------------
create policy "questions: student reads questions in own attempts" on public.questions
  for select to authenticated using (
    exists (
      select 1
      from public.attempt_questions aq
      join public.attempts a on a.id = aq.attempt_id
      where aq.question_id = questions.id
        and a.user_id = (select auth.uid())
    )
  );
create policy "questions: admin reads all" on public.questions
  for select to authenticated using ((select public.is_admin()));
create policy "questions: admin writes" on public.questions
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- question_keys: admins only. Students get answers ONLY from the
-- review function (Phase 6), and only after their attempt is finished.
create policy "question_keys: admin only" on public.question_keys
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- attempts and their children: own rows, read-only ----------
create policy "attempts: read own" on public.attempts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "attempts: admin reads all" on public.attempts
  for select to authenticated using ((select public.is_admin()));

create policy "attempt_questions: read own" on public.attempt_questions
  for select to authenticated using (
    exists (select 1 from public.attempts a
            where a.id = attempt_questions.attempt_id and a.user_id = (select auth.uid()))
  );
create policy "attempt_questions: admin reads all" on public.attempt_questions
  for select to authenticated using ((select public.is_admin()));

create policy "responses: read own" on public.responses
  for select to authenticated using (
    exists (select 1 from public.attempts a
            where a.id = responses.attempt_id and a.user_id = (select auth.uid()))
  );
create policy "responses: admin reads all" on public.responses
  for select to authenticated using ((select public.is_admin()));

create policy "user_topic_stats: read own" on public.user_topic_stats
  for select to authenticated using (user_id = (select auth.uid()));

create policy "entitlements: read own" on public.entitlements
  for select to authenticated using (user_id = (select auth.uid()));
create policy "entitlements: admin all" on public.entitlements
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- settings -------------------------------------------------
create policy "settings: anyone reads public" on public.settings
  for select to anon, authenticated using (is_public or (select public.is_admin()));
create policy "settings: admin writes" on public.settings
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- admin_audit_log: admins read; admins append their own entries
create policy "audit: admin reads" on public.admin_audit_log
  for select to authenticated using ((select public.is_admin()));
create policy "audit: admin appends own" on public.admin_audit_log
  for insert to authenticated
  with check ((select public.is_admin()) and admin_id = (select auth.uid()));

-- ---------- Future tables get no automatic access --------------------
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
