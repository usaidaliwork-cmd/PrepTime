-- =====================================================================
-- Phase 2 / migration 1: tables, types, indexes, triggers.
-- Security rules (RLS) are in migration 2. Seed data is in migration 3.
-- =====================================================================

-- ---------- Types ----------------------------------------------------
create type public.user_role as enum ('student', 'admin');
create type public.difficulty as enum ('easy', 'medium', 'hard');
create type public.template_type as enum ('full_mock', 'subject', 'topic', 'custom');
create type public.attempt_status as enum ('in_progress', 'submitted', 'expired');

-- ---------- Shared trigger: keep updated_at current ------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- Profiles -------------------------------------------------
-- One row per auth user. Created automatically by a trigger on sign-up.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 100),
  avatar_path text check (char_length(avatar_path) <= 300),
  role        public.user_role not null default 'student',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- New auth user -> profile row. The role is ALWAYS 'student' here; it is never
-- taken from sign-up metadata (which the user controls). Admins are promoted
-- manually with SQL or by another admin.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 100)
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Exams, subjects, topics ----------------------------------
create table public.exams (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name       text not null,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.subjects (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name       text not null,
  -- the question-ID prefix used in the bank files, e.g. MATH, PHY, ENG
  code       text not null unique,
  has_latex  boolean not null default false,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- Which subjects belong to which exam (a subject can be shared, e.g. Physics in NET and ECAT).
create table public.exam_subjects (
  exam_id    uuid not null references public.exams (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  sort_order int  not null default 0,
  primary key (exam_id, subject_id)
);

create table public.topics (
  id              uuid primary key default gen_random_uuid(),
  subject_id      uuid not null references public.subjects (id) on delete cascade,
  parent_topic_id uuid references public.topics (id) on delete set null,
  name            text not null,
  -- default share of a subject section in a full mock (from the *_weightage.json files),
  -- used when a template section does not set its own topic distribution
  default_weight  numeric(6, 3) not null default 0 check (default_weight >= 0),
  sort_order      int not null default 0,
  created_at      timestamptz not null default now()
);
create unique index topics_unique_name on public.topics (subject_id, coalesce(parent_topic_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));
create index topics_subject on public.topics (subject_id);

-- ---------- Questions ------------------------------------------------
-- Each row is one immutable VERSION of a question. Editing a question inserts a
-- new row (version + 1) and marks the old one is_current = false, so attempts
-- that used the old version still show exactly what the student saw.
create table public.questions (
  id            uuid primary key default gen_random_uuid(),
  external_id   text not null check (external_id ~ '^[A-Z0-9-]+$'),   -- e.g. MATH-TR-1001
  version       int  not null default 1 check (version >= 1),
  is_current    boolean not null default true,
  is_active     boolean not null default true,                       -- false = deactivated by admin
  subject_id    uuid not null references public.subjects (id),
  topic_id      uuid not null references public.topics (id),
  subtopic      text not null default '',
  difficulty    public.difficulty not null,
  style         text,
  language      text not null default 'en',                          -- room for Urdu later
  question_text text not null,
  options       jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  has_latex     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (external_id, version)
);
create unique index questions_one_current on public.questions (external_id) where is_current;
create index questions_pick on public.questions (subject_id, topic_id, difficulty) where is_current and is_active;
create index questions_topic on public.questions (topic_id);
create trigger questions_updated_at before update on public.questions
  for each row execute function public.set_updated_at();

-- Correct answers and solutions. NEVER readable by students (see RLS migration).
create table public.question_keys (
  question_id    uuid primary key references public.questions (id) on delete cascade,
  correct_option smallint not null check (correct_option between 0 and 3),  -- index into questions.options
  solution       text not null default ''
);

-- ---------- Products and entitlements (payments later) ---------------
create table public.products (
  slug        text primary key check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  description text not null default '',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.entitlements (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  product_slug text not null references public.products (slug),
  valid_from   timestamptz not null default now(),
  valid_until  timestamptz,
  source       text not null default 'manual',    -- e.g. 'manual', 'safepay-webhook'
  created_at   timestamptz not null default now()
);
create index entitlements_user on public.entitlements (user_id, product_slug);

-- ---------- Test templates -------------------------------------------
-- sections: [{ "subject": "mathematics", "count": 100,
--              "topic_distribution": null | { "<topic name>": <weight>, ... },
--              "topics": null | ["<topic name>", ...],
--              "difficulty_mix": { "easy": 0.4, "medium": 0.5, "hard": 0.1 } }, ...]
-- marking_scheme: { "correct": 1, "wrong": 0, "unanswered": 0 }
create table public.test_templates (
  id               uuid primary key default gen_random_uuid(),
  exam_id          uuid not null references public.exams (id),
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  code             text not null,                     -- short code shown on the exam screen, e.g. MOCK-01
  name             text not null,
  description      text not null default '',
  type             public.template_type not null,
  duration_minutes int  not null check (duration_minutes between 1 and 600),
  sections         jsonb not null check (jsonb_typeof(sections) = 'array' and jsonb_array_length(sections) >= 1),
  marking_scheme   jsonb not null default '{"correct": 1, "wrong": 0, "unanswered": 0}',
  is_published     boolean not null default false,
  is_free          boolean not null default true,
  required_product text references public.products (slug),
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger test_templates_updated_at before update on public.test_templates
  for each row execute function public.set_updated_at();

-- ---------- Attempts -------------------------------------------------
create table public.attempts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  template_id       uuid references public.test_templates (id) on delete set null,
  -- copy of the template (name, code, sections, marking, duration) at start time,
  -- so later template edits never change an old attempt
  template_snapshot jsonb not null,
  started_at        timestamptz not null default now(),
  ends_at           timestamptz not null,               -- set by the server
  submitted_at      timestamptz,
  status            public.attempt_status not null default 'in_progress',
  score             numeric(8, 2),
  max_score         numeric(8, 2),
  result_summary    jsonb,                              -- calculated once at grading
  check (ends_at > started_at)
);
create index attempts_user on public.attempts (user_id, started_at desc);
create index attempts_template on public.attempts (template_id, status);
create index attempts_overdue on public.attempts (ends_at) where status = 'in_progress';

-- The questions of an attempt, fixed when it starts.
-- option_order is the display order, e.g. {2,0,3,1} = show option 2 first.
create table public.attempt_questions (
  attempt_id    uuid not null references public.attempts (id) on delete cascade,
  question_id   uuid not null references public.questions (id),
  position      int  not null check (position >= 0),
  section_index int  not null default 0 check (section_index >= 0),
  option_order  smallint[] not null check (array_length(option_order, 1) = 4),
  primary key (attempt_id, position),
  unique (attempt_id, question_id)
);
create index attempt_questions_question on public.attempt_questions (question_id);

create table public.responses (
  attempt_id           uuid not null references public.attempts (id) on delete cascade,
  question_id          uuid not null references public.questions (id),
  selected_option      smallint check (selected_option between 0 and 3),  -- index into questions.options; null = unanswered
  is_marked_for_review boolean not null default false,
  time_spent_seconds   int not null default 0 check (time_spent_seconds >= 0),
  updated_at           timestamptz not null default now(),
  primary key (attempt_id, question_id),
  foreign key (attempt_id, question_id) references public.attempt_questions (attempt_id, question_id) on delete cascade
);

-- ---------- Per-student topic stats (updated once per graded attempt) ----
-- subtopic = '' is the whole-topic row; other rows are per subtopic.
create table public.user_topic_stats (
  user_id            uuid not null references public.profiles (id) on delete cascade,
  topic_id           uuid not null references public.topics (id) on delete cascade,
  subtopic           text not null default '',
  attempted          int  not null default 0 check (attempted >= 0),
  correct            int  not null default 0 check (correct >= 0),
  total_time_seconds int  not null default 0 check (total_time_seconds >= 0),
  history            jsonb not null default '[]',   -- [{ "attempt_id", "at", "attempted", "correct" }, ...]
  updated_at         timestamptz not null default now(),
  primary key (user_id, topic_id, subtopic)
);

-- ---------- Settings and feature flags -------------------------------
create table public.settings (
  key        text primary key check (key ~ '^[a-z0-9_]+$'),
  value      jsonb not null,
  is_public  boolean not null default false,   -- public = readable by everyone (e.g. feature flags)
  updated_at timestamptz not null default now()
);
create trigger settings_updated_at before update on public.settings
  for each row execute function public.set_updated_at();

-- ---------- Admin audit log ------------------------------------------
create table public.admin_audit_log (
  id         bigint generated always as identity primary key,
  admin_id   uuid references public.profiles (id) on delete set null,
  action     text not null,
  target     text not null,
  details    jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index admin_audit_log_created on public.admin_audit_log (created_at desc);
