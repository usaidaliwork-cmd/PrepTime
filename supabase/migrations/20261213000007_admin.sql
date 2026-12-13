-- Phase 7: admin panel.
--
-- Every admin change goes through one of the admin_* functions below. Each one
-- checks the admin role itself and writes admin_audit_log in the same
-- transaction, so a change can never happen without its log entry.
-- Admins therefore lose direct write access to the content tables.
-- Reads still use the normal row-level security (admins can read everything).
--
-- Error codes (mapped to messages in src/features/admin/errors.ts):
--   not_authenticated, not_admin, invalid_input, not_found, duplicate_id,
--   duplicate_name, duplicate_slug, topic_subject_mismatch, template_invalid,
--   unknown_setting, too_many

-- ---------------------------------------------------------------------------
-- 1. No direct writes: everything goes through the audited functions.
-- ---------------------------------------------------------------------------
revoke insert, update, delete on public.exams, public.subjects, public.exam_subjects,
  public.topics, public.questions, public.question_keys, public.test_templates,
  public.settings, public.products, public.entitlements from authenticated;
revoke insert on public.admin_audit_log from authenticated;

-- ---------------------------------------------------------------------------
-- 2. Helpers (not callable from outside).
-- ---------------------------------------------------------------------------
create function public._require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  if not exists (select 1 from public.profiles where id = v_user and role = 'admin') then
    raise exception 'not_admin';
  end if;
  return v_user;
end;
$$;

create function public._audit(p_admin uuid, p_action text, p_target text, p_details jsonb default '{}')
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.admin_audit_log (admin_id, action, target, details)
  values (p_admin, p_action, p_target, coalesce(p_details, '{}'));
$$;

-- Rename a topic inside template sections (topics list and topic_distribution keys).
-- p_new_name null = remove it. Weights of two names that become one are added.
create function public._rename_topic_in_sections(p_sections jsonb, p_subject_slug text, p_old text, p_new text)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_out   jsonb := '[]';
  v_sec   jsonb;
  v_names jsonb;
  v_dist  jsonb;
  k       text;
  v       jsonb;
begin
  for v_sec in select * from jsonb_array_elements(p_sections) loop
    if v_sec ->> 'subject' = p_subject_slug then
      if jsonb_typeof(v_sec -> 'topics') = 'array' then
        select coalesce(jsonb_agg(distinct n), '[]') into v_names
        from (
          select case when lower(x) = lower(p_old) then p_new else x end as n
          from jsonb_array_elements_text(v_sec -> 'topics') x
        ) m
        where n is not null;
        v_sec := jsonb_set(v_sec, '{topics}', v_names);
      end if;
      if jsonb_typeof(v_sec -> 'topic_distribution') = 'object' then
        v_dist := '{}';
        for k, v in select * from jsonb_each(v_sec -> 'topic_distribution') loop
          if lower(k) = lower(p_old) then
            k := p_new;
          end if;
          if k is not null then
            v_dist := v_dist || jsonb_build_object(k, coalesce((v_dist ->> k)::numeric, 0) + (v #>> '{}')::numeric);
          end if;
        end loop;
        v_sec := jsonb_set(v_sec, '{topic_distribution}', v_dist);
      end if;
    end if;
    v_out := v_out || jsonb_build_array(v_sec);
  end loop;
  return v_out;
end;
$$;

-- Safety net for template sections (the admin form validates first, with friendlier messages).
create function public._check_sections(p_sections jsonb)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sec     jsonb;
  v_subject uuid;
  v_mix     jsonb;
  k         text;
  v         jsonb;
  v_sum     numeric;
begin
  if jsonb_typeof(p_sections) <> 'array' or jsonb_array_length(p_sections) not between 1 and 10 then
    raise exception 'template_invalid';
  end if;
  for v_sec in select * from jsonb_array_elements(p_sections) loop
    select id into v_subject from public.subjects where slug = v_sec ->> 'subject';
    if v_subject is null
       or jsonb_typeof(v_sec -> 'count') <> 'number'
       or (v_sec ->> 'count')::numeric not between 1 and 300
       or (v_sec ->> 'count')::numeric <> floor((v_sec ->> 'count')::numeric) then
      raise exception 'template_invalid';
    end if;

    v_mix := v_sec -> 'difficulty_mix';
    if jsonb_typeof(v_mix) <> 'object' then
      raise exception 'template_invalid';
    end if;
    v_sum := 0;
    for k, v in select * from jsonb_each(v_mix) loop
      if k not in ('easy', 'medium', 'hard') or jsonb_typeof(v) <> 'number' or (v #>> '{}')::numeric < 0 then
        raise exception 'template_invalid';
      end if;
      v_sum := v_sum + (v #>> '{}')::numeric;
    end loop;
    if v_sum <= 0 then
      raise exception 'template_invalid';
    end if;

    if jsonb_typeof(v_sec -> 'topics') = 'array' then
      if jsonb_array_length(v_sec -> 'topics') = 0 or exists (
        select 1 from jsonb_array_elements_text(v_sec -> 'topics') n
        where not exists (select 1 from public.topics t
                          where t.subject_id = v_subject and t.parent_topic_id is null and lower(t.name) = lower(n))
      ) then
        raise exception 'template_invalid';
      end if;
    elsif coalesce(jsonb_typeof(v_sec -> 'topics'), 'null') <> 'null' then
      raise exception 'template_invalid';
    end if;

    if jsonb_typeof(v_sec -> 'topic_distribution') = 'object' then
      v_sum := 0;
      for k, v in select * from jsonb_each(v_sec -> 'topic_distribution') loop
        if jsonb_typeof(v) <> 'number' or (v #>> '{}')::numeric < 0
           or not exists (select 1 from public.topics t
                          where t.subject_id = v_subject and t.parent_topic_id is null and lower(t.name) = lower(k)) then
          raise exception 'template_invalid';
        end if;
        v_sum := v_sum + (v #>> '{}')::numeric;
      end loop;
      if v_sum <= 0 then
        raise exception 'template_invalid';
      end if;
    elsif coalesce(jsonb_typeof(v_sec -> 'topic_distribution'), 'null') <> 'null' then
      raise exception 'template_invalid';
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Questions
-- ---------------------------------------------------------------------------

-- Create a question (p_external_id null or new) or save an edit as a new version.
-- p_data: subject_id (new only), topic_id, subtopic, difficulty, style,
--         question_text, options[4], correct_option (0-3), solution, has_latex
-- Returns { external_id, version, changed }.
create function public.admin_save_question(p_external_id text, p_data jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin    uuid := public._require_admin();
  v_old      public.questions;
  v_old_key  public.question_keys;
  v_subject  uuid;
  v_topic    uuid := (p_data ->> 'topic_id')::uuid;
  v_options  jsonb := p_data -> 'options';
  v_correct  smallint := (p_data ->> 'correct_option')::smallint;
  v_text     text := btrim(coalesce(p_data ->> 'question_text', ''));
  v_sub      text := btrim(coalesce(p_data ->> 'subtopic', ''));
  v_style    text := nullif(btrim(coalesce(p_data ->> 'style', '')), '');
  v_solution text := btrim(coalesce(p_data ->> 'solution', ''));
  v_diff     public.difficulty := (p_data ->> 'difficulty')::public.difficulty;
  v_latex    boolean := coalesce((p_data ->> 'has_latex')::boolean, false);
  v_id       text := upper(btrim(coalesce(p_external_id, '')));
  v_code     text;
  v_new      uuid;
begin
  -- input checks
  if v_text = '' or char_length(v_text) > 5000 or char_length(v_sub) > 200 or char_length(v_solution) > 5000
     or char_length(coalesce(v_style, '')) > 100
     or v_correct is null or v_correct not between 0 and 3
     or jsonb_typeof(v_options) <> 'array' or jsonb_array_length(v_options) <> 4
     or exists (select 1 from jsonb_array_elements(v_options) o
                where jsonb_typeof(o) <> 'string' or btrim(o #>> '{}') = '' or char_length(o #>> '{}') > 1000)
     or (select count(distinct btrim(o #>> '{}')) from jsonb_array_elements(v_options) o) <> 4 then
    raise exception 'invalid_input';
  end if;
  select jsonb_agg(btrim(o #>> '{}') order by i) into v_options
  from jsonb_array_elements(v_options) with ordinality as x (o, i);

  if v_id <> '' then
    select * into v_old from public.questions where external_id = v_id and is_current;
  end if;

  if v_old.id is not null then
    v_subject := v_old.subject_id;
  else
    v_subject := (p_data ->> 'subject_id')::uuid;
    select code into v_code from public.subjects where id = v_subject;
    if v_code is null then
      raise exception 'invalid_input';
    end if;
    if v_id = '' then
      -- next free <CODE>-ADM-<n>
      select v_code || '-ADM-' || lpad((coalesce(max(substring(external_id from '-ADM-(\d+)$')::int), 0) + 1)::text, 4, '0')
        into v_id
      from public.questions where external_id like v_code || '-ADM-%';
    elsif v_id !~ '^[A-Z0-9]+(-[A-Z0-9]+)+$' then
      raise exception 'invalid_input';
    elsif exists (select 1 from public.questions where external_id = v_id) then
      raise exception 'duplicate_id';
    end if;
  end if;

  if not exists (select 1 from public.topics where id = v_topic and subject_id = v_subject) then
    raise exception 'topic_subject_mismatch';
  end if;

  if v_old.id is not null then
    select * into v_old_key from public.question_keys where question_id = v_old.id;
    if v_old.topic_id = v_topic and v_old.subtopic = v_sub and v_old.difficulty = v_diff
       and v_old.style is not distinct from v_style and v_old.question_text = v_text
       and v_old.options = v_options and v_old.has_latex = v_latex
       and v_old_key.correct_option = v_correct and v_old_key.solution = v_solution then
      return jsonb_build_object('external_id', v_id, 'version', v_old.version, 'changed', false);
    end if;
    update public.questions set is_current = false where id = v_old.id;
  end if;

  insert into public.questions (
    external_id, version, is_current, is_active, subject_id, topic_id, subtopic, difficulty,
    style, question_text, options, has_latex, content_hash, source
  ) values (
    v_id, coalesce(v_old.version, 0) + 1, true, coalesce(v_old.is_active, true), v_subject, v_topic, v_sub, v_diff,
    v_style, v_text, v_options, v_latex, null, 'admin'
  ) returning id into v_new;
  insert into public.question_keys (question_id, correct_option, solution) values (v_new, v_correct, v_solution);

  perform public._audit(v_admin, case when v_old.id is null then 'question.create' else 'question.edit' end, v_id,
    jsonb_build_object('version', coalesce(v_old.version, 0) + 1,
                       'answer_changed', v_old.id is not null and v_old_key.correct_option <> v_correct));
  return jsonb_build_object('external_id', v_id, 'version', coalesce(v_old.version, 0) + 1, 'changed', true);
end;
$$;

-- Deactivate (hide from new tests) or reactivate a question. Not content: no new version.
create function public.admin_set_question_active(p_external_id text, p_active boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
begin
  update public.questions set is_active = p_active where external_id = p_external_id and is_current;
  if not found then
    raise exception 'not_found';
  end if;
  perform public._audit(v_admin, case when p_active then 'question.activate' else 'question.deactivate' end, p_external_id);
end;
$$;

-- Fix topic labels: move questions (their current versions) to another topic of the
-- same subject, optionally setting a new subtopic. Old attempts keep the old labels.
create function public.admin_move_questions(p_external_ids text[], p_topic_id uuid, p_subtopic text default null)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin   uuid := public._require_admin();
  v_subject uuid;
  v_n       int;
begin
  if coalesce(array_length(p_external_ids, 1), 0) = 0 or char_length(coalesce(p_subtopic, '')) > 200 then
    raise exception 'invalid_input';
  end if;
  if array_length(p_external_ids, 1) > 500 then
    raise exception 'too_many';
  end if;
  select subject_id into v_subject from public.topics where id = p_topic_id;
  if v_subject is null then
    raise exception 'not_found';
  end if;
  if exists (select 1 from public.questions
             where external_id = any (p_external_ids) and is_current and subject_id <> v_subject) then
    raise exception 'topic_subject_mismatch';
  end if;
  update public.questions
     set topic_id = p_topic_id, subtopic = coalesce(btrim(p_subtopic), subtopic)
   where external_id = any (p_external_ids) and is_current;
  get diagnostics v_n = row_count;
  perform public._audit(v_admin, 'question.move', (select name from public.topics where id = p_topic_id),
    jsonb_build_object('count', v_n, 'subtopic', p_subtopic,
                       'ids', to_jsonb(p_external_ids[1:50])));
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Bulk import (the admin form validates the file with the same code as the
--    command-line importer, then sends batches here)
-- ---------------------------------------------------------------------------

-- Dry run: what would happen, without changing anything.
create function public.admin_import_preview(p_subject_id uuid, p_questions jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
begin
  if not exists (select 1 from public.subjects where id = p_subject_id) or jsonb_typeof(p_questions) <> 'array' then
    raise exception 'invalid_input';
  end if;
  if jsonb_array_length(p_questions) > 1000 then
    raise exception 'too_many';
  end if;
  return (
    with items as (
      select q ->> 'external_id' as external_id, q ->> 'content_hash' as hash, q ->> 'topic' as topic
      from jsonb_array_elements(p_questions) q
    ), classified as (
      select i.*,
             case when e.id is null then 'new'
                  when e.content_hash = i.hash then 'unchanged'
                  when e.source = 'admin' then 'protected'
                  else 'changed' end as kind
      from items i
      left join public.questions e on e.external_id = i.external_id and e.is_current
    )
    select jsonb_build_object(
      'new',       count(*) filter (where kind = 'new'),
      'changed',   count(*) filter (where kind = 'changed'),
      'unchanged', count(*) filter (where kind = 'unchanged'),
      'protected', coalesce(jsonb_agg(external_id) filter (where kind = 'protected'), '[]'),
      'changed_ids', coalesce((jsonb_agg(external_id) filter (where kind = 'changed')), '[]'),
      'new_topics', coalesce((
        select jsonb_agg(distinct c.topic) from classified c
        where not exists (select 1 from public.topics t
                          where t.subject_id = p_subject_id and t.parent_topic_id is null and lower(t.name) = lower(c.topic))
      ), '[]')
    )
    from classified
  );
end;
$$;

create function public.admin_import_questions(p_subject_id uuid, p_questions jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin  uuid := public._require_admin();
  v_result jsonb;
begin
  if not exists (select 1 from public.subjects where id = p_subject_id) or jsonb_typeof(p_questions) <> 'array' then
    raise exception 'invalid_input';
  end if;
  if jsonb_array_length(p_questions) > 1000 then
    raise exception 'too_many';
  end if;
  v_result := public.import_question_batch(p_subject_id, p_questions);
  perform public._audit(v_admin, 'question.import', (select slug from public.subjects where id = p_subject_id),
    v_result - 'protected_admin_edits' || jsonb_build_object('rows', jsonb_array_length(p_questions)));
  return v_result;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Topics
-- ---------------------------------------------------------------------------
create function public.admin_create_topic(p_subject_id uuid, p_name text, p_weight numeric default 0)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_name  text := btrim(coalesce(p_name, ''));
  v_id    uuid;
begin
  if v_name = '' or char_length(v_name) > 120 or coalesce(p_weight, 0) < 0 or p_weight > 100
     or not exists (select 1 from public.subjects where id = p_subject_id) then
    raise exception 'invalid_input';
  end if;
  if exists (select 1 from public.topics where subject_id = p_subject_id and parent_topic_id is null
             and lower(name) = lower(v_name)) then
    raise exception 'duplicate_name';
  end if;
  insert into public.topics (subject_id, name, default_weight) values (p_subject_id, v_name, coalesce(p_weight, 0))
    returning id into v_id;
  perform public._audit(v_admin, 'topic.create', v_name);
  return v_id;
end;
$$;

-- Rename a topic and/or change its default weight. Templates that name it are updated too.
create function public.admin_update_topic(p_topic_id uuid, p_name text, p_weight numeric)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_topic public.topics;
  v_slug  text;
  v_name  text := btrim(coalesce(p_name, ''));
begin
  select * into v_topic from public.topics where id = p_topic_id;
  if v_topic.id is null then
    raise exception 'not_found';
  end if;
  if v_name = '' or char_length(v_name) > 120 or p_weight is null or p_weight < 0 or p_weight > 100 then
    raise exception 'invalid_input';
  end if;
  if lower(v_name) <> lower(v_topic.name) and exists (
       select 1 from public.topics where subject_id = v_topic.subject_id and parent_topic_id is null
       and lower(name) = lower(v_name) and id <> p_topic_id) then
    raise exception 'duplicate_name';
  end if;
  update public.topics set name = v_name, default_weight = p_weight where id = p_topic_id;
  if v_name <> v_topic.name then
    select slug into v_slug from public.subjects where id = v_topic.subject_id;
    update public.test_templates
       set sections = public._rename_topic_in_sections(sections, v_slug, v_topic.name, v_name)
     where sections::text ilike '%' || v_topic.name || '%';
  end if;
  perform public._audit(v_admin, 'topic.update', v_name,
    jsonb_build_object('old_name', v_topic.name, 'old_weight', v_topic.default_weight, 'weight', p_weight));
end;
$$;

-- Merge one topic into another of the same subject: questions (every version),
-- students' topic stats, templates and weight move over; the first topic is removed.
create function public.admin_merge_topics(p_from uuid, p_into uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_from  public.topics;
  v_into  public.topics;
  v_slug  text;
  v_moved int;
begin
  select * into v_from from public.topics where id = p_from;
  select * into v_into from public.topics where id = p_into;
  if v_from.id is null or v_into.id is null then
    raise exception 'not_found';
  end if;
  if v_from.id = v_into.id then
    raise exception 'invalid_input';
  end if;
  if v_from.subject_id <> v_into.subject_id then
    raise exception 'topic_subject_mismatch';
  end if;

  update public.questions set topic_id = p_into where topic_id = p_from;
  get diagnostics v_moved = row_count;
  update public.topics set parent_topic_id = p_into where parent_topic_id = p_from;

  -- students' stats: add the rows together, combining history entries of the same attempt
  insert into public.user_topic_stats as s
    (user_id, topic_id, subtopic, attempted, correct, total_time_seconds, history, updated_at)
  select user_id, p_into, subtopic, attempted, correct, total_time_seconds, history, now()
  from public.user_topic_stats where topic_id = p_from
  on conflict (user_id, topic_id, subtopic) do update
    set attempted = s.attempted + excluded.attempted,
        correct = s.correct + excluded.correct,
        total_time_seconds = s.total_time_seconds + excluded.total_time_seconds,
        history = (
          select coalesce(jsonb_agg(jsonb_build_object('attempt_id', aid, 'at', at, 'attempted', att, 'correct', cor)
                                    order by at), '[]')
          from (
            select e ->> 'attempt_id' as aid, max(e ->> 'at') as at,
                   sum((e ->> 'attempted')::int) as att, sum((e ->> 'correct')::int) as cor
            from jsonb_array_elements(s.history || excluded.history) e
            group by 1
            order by 2 desc
            limit 100
          ) h
        ),
        updated_at = now();
  delete from public.user_topic_stats where topic_id = p_from;

  select slug into v_slug from public.subjects where id = v_from.subject_id;
  update public.test_templates
     set sections = public._rename_topic_in_sections(sections, v_slug, v_from.name, v_into.name)
   where sections::text ilike '%' || v_from.name || '%';
  update public.topics set default_weight = default_weight + v_from.default_weight where id = p_into;
  delete from public.topics where id = p_from;

  perform public._audit(v_admin, 'topic.merge', v_into.name,
    jsonb_build_object('merged', v_from.name, 'question_rows', v_moved));
  return jsonb_build_object('question_rows', v_moved);
end;
$$;

-- Move every current question with one subtopic to another topic (e.g. the
-- "geometry scaling" questions filed under the wrong Physics topic).
create function public.admin_move_subtopic(p_from uuid, p_subtopic text, p_to uuid, p_new_subtopic text default null)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_ids   text[];
begin
  select array_agg(external_id) into v_ids from public.questions
   where topic_id = p_from and subtopic = coalesce(p_subtopic, '') and is_current;
  if v_ids is null then
    raise exception 'not_found';
  end if;
  -- reuse the checks and audit of admin_move_questions, in batches of 500
  return (
    select coalesce(sum(public.admin_move_questions(v_ids[i:i + 499], p_to, coalesce(p_new_subtopic, p_subtopic))), 0)::int
    from generate_series(1, array_length(v_ids, 1), 500) i
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Test templates
-- ---------------------------------------------------------------------------
-- p_id null = create. p_data: slug, code, name, description, type, duration_minutes,
-- sections, marking_scheme {correct, wrong, unanswered}, is_published, is_free,
-- required_product, sort_order, exam_id (optional)
create function public.admin_save_template(p_id uuid, p_data jsonb)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin   uuid := public._require_admin();
  v_id      uuid;
  v_exam    uuid := coalesce((p_data ->> 'exam_id')::uuid, (select id from public.exams where is_active order by created_at limit 1));
  v_marking jsonb := p_data -> 'marking_scheme';
  v_free    boolean := coalesce((p_data ->> 'is_free')::boolean, true);
  v_product text := nullif(p_data ->> 'required_product', '');
begin
  perform public._check_sections(p_data -> 'sections');
  if coalesce(p_data ->> 'slug', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(p_data ->> 'slug') > 80
     or btrim(coalesce(p_data ->> 'name', '')) = '' or char_length(p_data ->> 'name') > 120
     or btrim(coalesce(p_data ->> 'code', '')) = '' or char_length(p_data ->> 'code') > 20
     or char_length(coalesce(p_data ->> 'description', '')) > 1000
     or coalesce(p_data ->> 'type', '') not in ('full_mock', 'subject', 'topic', 'custom')
     or (p_data ->> 'duration_minutes')::int is null or (p_data ->> 'duration_minutes')::int not between 1 and 600
     or jsonb_typeof(v_marking) <> 'object'
     or jsonb_typeof(v_marking -> 'correct') <> 'number' or (v_marking ->> 'correct')::numeric not between 0 and 100
     or jsonb_typeof(v_marking -> 'wrong') <> 'number' or (v_marking ->> 'wrong')::numeric not between -100 and 0
     or jsonb_typeof(v_marking -> 'unanswered') <> 'number' or (v_marking ->> 'unanswered')::numeric not between -100 and 100
     or v_exam is null or not exists (select 1 from public.exams where id = v_exam)
     or (not v_free and (v_product is null or not exists (select 1 from public.products where slug = v_product))) then
    raise exception 'invalid_input';
  end if;
  if exists (select 1 from public.test_templates where slug = p_data ->> 'slug' and id is distinct from p_id) then
    raise exception 'duplicate_slug';
  end if;

  if p_id is null then
    insert into public.test_templates (exam_id, slug, code, name, description, type, duration_minutes, sections,
                                       marking_scheme, is_published, is_free, required_product, sort_order)
    values (v_exam, p_data ->> 'slug', btrim(p_data ->> 'code'), btrim(p_data ->> 'name'),
            coalesce(p_data ->> 'description', ''), (p_data ->> 'type')::public.template_type,
            (p_data ->> 'duration_minutes')::int, p_data -> 'sections',
            jsonb_build_object('correct', (v_marking ->> 'correct')::numeric, 'wrong', (v_marking ->> 'wrong')::numeric,
                               'unanswered', (v_marking ->> 'unanswered')::numeric),
            coalesce((p_data ->> 'is_published')::boolean, false), v_free, case when v_free then null else v_product end,
            coalesce((p_data ->> 'sort_order')::int, 0))
    returning id into v_id;
  else
    update public.test_templates set
      exam_id = v_exam, slug = p_data ->> 'slug', code = btrim(p_data ->> 'code'), name = btrim(p_data ->> 'name'),
      description = coalesce(p_data ->> 'description', ''), type = (p_data ->> 'type')::public.template_type,
      duration_minutes = (p_data ->> 'duration_minutes')::int, sections = p_data -> 'sections',
      marking_scheme = jsonb_build_object('correct', (v_marking ->> 'correct')::numeric,
                                          'wrong', (v_marking ->> 'wrong')::numeric,
                                          'unanswered', (v_marking ->> 'unanswered')::numeric),
      is_published = coalesce((p_data ->> 'is_published')::boolean, false), is_free = v_free,
      required_product = case when v_free then null else v_product end,
      sort_order = coalesce((p_data ->> 'sort_order')::int, 0)
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'not_found';
    end if;
  end if;
  perform public._audit(v_admin, case when p_id is null then 'template.create' else 'template.edit' end,
    p_data ->> 'slug', jsonb_build_object('published', coalesce((p_data ->> 'is_published')::boolean, false)));
  return v_id;
end;
$$;

-- Delete a template. Past attempts keep their copy of it (template_snapshot).
create function public.admin_delete_template(p_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_slug  text;
begin
  delete from public.test_templates where id = p_id returning slug into v_slug;
  if v_slug is null then
    raise exception 'not_found';
  end if;
  perform public._audit(v_admin, 'template.delete', v_slug);
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Settings and feature flags (existing keys only, same JSON type)
-- ---------------------------------------------------------------------------
create function public.admin_set_setting(p_key text, p_value jsonb)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_old   jsonb;
begin
  select value into v_old from public.settings where key = p_key;
  if v_old is null then
    raise exception 'unknown_setting';
  end if;
  if p_value is null or jsonb_typeof(p_value) <> jsonb_typeof(v_old)
     or (jsonb_typeof(p_value) = 'number' and ((p_value #>> '{}')::numeric < 0 or (p_value #>> '{}')::numeric > 1000000))
     or (jsonb_typeof(p_value) = 'string' and char_length(p_value #>> '{}') > 1000) then
    raise exception 'invalid_input';
  end if;
  update public.settings set value = p_value where key = p_key;
  perform public._audit(v_admin, 'setting.update', p_key, jsonb_build_object('from', v_old, 'to', p_value));
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Stats
-- ---------------------------------------------------------------------------
-- Users, attempts per day (Pakistan time), hardest questions, and questions whose
-- answer key may be wrong (very low accuracy, or most students pick the same wrong option).
create function public.admin_stats(p_days int default 30, p_min_answers int default 10)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_days  int := least(greatest(coalesce(p_days, 30), 7), 365);
  v_min   int := least(greatest(coalesce(p_min_answers, 10), 1), 1000);
  v_today date := (now() at time zone 'Asia/Karachi')::date;
begin
  return (
    with per_option as (
      select r.question_id, r.selected_option, count(*) as n
      from public.responses r
      join public.attempts a on a.id = r.attempt_id and a.status <> 'in_progress'
      where r.selected_option is not null
      group by 1, 2
    ), per_question as (
      select p.question_id,
             sum(p.n)::int as answered,
             coalesce(sum(p.n) filter (where p.selected_option = k.correct_option), 0)::int as correct,
             (array_agg(p.selected_option order by p.n desc)
                filter (where p.selected_option <> k.correct_option))[1] as top_wrong,
             coalesce(max(p.n) filter (where p.selected_option <> k.correct_option), 0)::int as top_wrong_n
      from per_option p
      join public.question_keys k on k.question_id = p.question_id
      group by p.question_id, k.correct_option
      having sum(p.n) >= v_min
    ), described as (
      select q.external_id, q.version, t.name as topic, s.name as subject,
             left(q.question_text, 140) as text, pq.answered, pq.correct,
             round(100.0 * pq.correct / pq.answered)::int as accuracy,
             pq.top_wrong, round(100.0 * pq.top_wrong_n / pq.answered)::int as top_wrong_pct,
             k.correct_option
      from per_question pq
      join public.questions q on q.id = pq.question_id
      join public.topics t on t.id = q.topic_id
      join public.subjects s on s.id = q.subject_id
      join public.question_keys k on k.question_id = q.id
    )
    select jsonb_build_object(
      'users', (select count(*) from public.profiles),
      'admins', (select count(*) from public.profiles where role = 'admin'),
      'new_users_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
      'attempts', (select count(*) from public.attempts),
      'finished', (select count(*) from public.attempts where status <> 'in_progress'),
      'in_progress', (select count(*) from public.attempts where status = 'in_progress'),
      'active_questions', (select count(*) from public.questions where is_current and is_active),
      'inactive_questions', (select count(*) from public.questions where is_current and not is_active),
      'min_answers', v_min,
      'per_day', (
        select jsonb_agg(jsonb_build_object('date', d::text,
                 'started', (select count(*) from public.attempts a
                             where (a.started_at at time zone 'Asia/Karachi')::date = d),
                 'finished', (select count(*) from public.attempts a
                              where a.status <> 'in_progress'
                                and (coalesce(a.submitted_at, a.ends_at) at time zone 'Asia/Karachi')::date = d))
               order by d)
        from generate_series(v_today - (v_days - 1), v_today, interval '1 day') g (d0)
        cross join lateral (select g.d0::date as d) x
      ),
      'hardest', coalesce((select jsonb_agg(to_jsonb(h) order by h.accuracy, h.answered desc)
                           from (select * from described order by accuracy, answered desc limit 10) h), '[]'),
      'suspicious', coalesce((select jsonb_agg(to_jsonb(x) order by x.accuracy)
                              from (select * from described
                                    where accuracy < 25 or top_wrong_pct >= 50
                                    order by accuracy limit 50) x), '[]')
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Who may call what
-- ---------------------------------------------------------------------------
revoke all on function public._require_admin() from public, anon, authenticated;
revoke all on function public._audit(uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public._rename_topic_in_sections(jsonb, text, text, text) from public, anon, authenticated;
revoke all on function public._check_sections(jsonb) from public, anon, authenticated;

revoke all on function public.admin_save_question(text, jsonb) from public, anon;
revoke all on function public.admin_set_question_active(text, boolean) from public, anon;
revoke all on function public.admin_move_questions(text[], uuid, text) from public, anon;
revoke all on function public.admin_import_preview(uuid, jsonb) from public, anon;
revoke all on function public.admin_import_questions(uuid, jsonb) from public, anon;
revoke all on function public.admin_create_topic(uuid, text, numeric) from public, anon;
revoke all on function public.admin_update_topic(uuid, text, numeric) from public, anon;
revoke all on function public.admin_merge_topics(uuid, uuid) from public, anon;
revoke all on function public.admin_move_subtopic(uuid, text, uuid, text) from public, anon;
revoke all on function public.admin_save_template(uuid, jsonb) from public, anon;
revoke all on function public.admin_delete_template(uuid) from public, anon;
revoke all on function public.admin_set_setting(text, jsonb) from public, anon;
revoke all on function public.admin_stats(int, int) from public, anon;

grant execute on function public.admin_save_question(text, jsonb) to authenticated;
grant execute on function public.admin_set_question_active(text, boolean) to authenticated;
grant execute on function public.admin_move_questions(text[], uuid, text) to authenticated;
grant execute on function public.admin_import_preview(uuid, jsonb) to authenticated;
grant execute on function public.admin_import_questions(uuid, jsonb) to authenticated;
grant execute on function public.admin_create_topic(uuid, text, numeric) to authenticated;
grant execute on function public.admin_update_topic(uuid, text, numeric) to authenticated;
grant execute on function public.admin_merge_topics(uuid, uuid) to authenticated;
grant execute on function public.admin_move_subtopic(uuid, text, uuid, text) to authenticated;
grant execute on function public.admin_save_template(uuid, jsonb) to authenticated;
grant execute on function public.admin_delete_template(uuid) to authenticated;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;
grant execute on function public.admin_stats(int, int) to authenticated;
