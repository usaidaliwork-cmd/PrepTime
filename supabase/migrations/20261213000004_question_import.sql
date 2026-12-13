-- =====================================================================
-- Phase 3: question import support.
-- =====================================================================

-- Fingerprint of a question's content, so re-importing can tell
-- "unchanged" from "changed" without comparing every field.
alter table public.questions add column content_hash text;

-- Where this version came from. The importer never overwrites a question whose
-- current version was edited in the admin panel ('admin').
alter table public.questions add column source text not null default 'import'
  check (source in ('import', 'admin'));

-- Import one batch of questions for one subject, all-or-nothing.
--   p_questions: [{ external_id, topic, subtopic, difficulty, style, question_text,
--                   options, has_latex, correct_option, solution, content_hash }, ...]
-- For each question:
--   * new external_id            -> insert version 1 (+ answer key)
--   * same content_hash          -> unchanged, skipped
--   * changed, current from file -> old version kept for past attempts, new version inserted
--   * changed, edited by admin   -> skipped (admin edits win), reported
-- Topics are created on first use. Returns counts and the skipped ids.
create function public.import_question_batch(p_subject_id uuid, p_questions jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  q            jsonb;
  v_topic_id   uuid;
  v_existing   record;
  v_new_id     uuid;
  v_inserted   int := 0;
  v_updated    int := 0;
  v_unchanged  int := 0;
  v_protected  text[] := '{}';
begin
  if not exists (select 1 from public.subjects where id = p_subject_id) then
    raise exception 'unknown subject %', p_subject_id;
  end if;

  for q in select * from jsonb_array_elements(p_questions) loop
    -- topic: find or create (top-level topics only; subtopics are stored as text)
    select id into v_topic_id from public.topics
      where subject_id = p_subject_id and parent_topic_id is null and lower(name) = lower(q ->> 'topic');
    if v_topic_id is null then
      insert into public.topics (subject_id, name) values (p_subject_id, q ->> 'topic')
        returning id into v_topic_id;
    end if;

    select id, version, content_hash, source, is_active into v_existing
      from public.questions where external_id = q ->> 'external_id' and is_current;

    if v_existing.id is not null and v_existing.content_hash = q ->> 'content_hash' then
      v_unchanged := v_unchanged + 1;
      continue;
    end if;

    if v_existing.id is not null and v_existing.source = 'admin' then
      v_protected := v_protected || (q ->> 'external_id');
      continue;
    end if;

    if v_existing.id is not null then
      update public.questions set is_current = false where id = v_existing.id;
    end if;

    insert into public.questions (
      external_id, version, is_current, is_active, subject_id, topic_id, subtopic, difficulty,
      style, question_text, options, has_latex, content_hash, source
    ) values (
      q ->> 'external_id',
      coalesce(v_existing.version, 0) + 1,
      true,
      coalesce(v_existing.is_active, true),   -- keep an admin's deactivation
      p_subject_id,
      v_topic_id,
      coalesce(q ->> 'subtopic', ''),
      (q ->> 'difficulty')::public.difficulty,
      nullif(q ->> 'style', ''),
      q ->> 'question_text',
      q -> 'options',
      coalesce((q ->> 'has_latex')::boolean, false),
      q ->> 'content_hash',
      'import'
    ) returning id into v_new_id;

    insert into public.question_keys (question_id, correct_option, solution)
      values (v_new_id, (q ->> 'correct_option')::smallint, coalesce(q ->> 'solution', ''));

    if v_existing.id is null then
      v_inserted := v_inserted + 1;
    else
      v_updated := v_updated + 1;
    end if;
  end loop;

  return jsonb_build_object(
    'inserted', v_inserted,
    'updated', v_updated,
    'unchanged', v_unchanged,
    'protected_admin_edits', to_jsonb(v_protected)
  );
end;
$$;

-- Set each topic's default share of a full-mock section (from the weightage files).
-- p_weights: { "<topic name>": <percent>, ... }. Returns names that matched no topic.
create function public.set_topic_weights(p_subject_id uuid, p_weights jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  k text;
  v jsonb;
  v_unmatched text[] := '{}';
begin
  for k, v in select * from jsonb_each(p_weights) loop
    update public.topics set default_weight = (v #>> '{}')::numeric
      where subject_id = p_subject_id and parent_topic_id is null and lower(name) = lower(k);
    if not found then
      v_unmatched := v_unmatched || k;
    end if;
  end loop;
  return to_jsonb(v_unmatched);
end;
$$;

-- Only the server (service role) may run these. Postgres lets PUBLIC execute
-- new functions by default, so take that away explicitly.
revoke all on function public.import_question_batch(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.set_topic_weights(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.import_question_batch(uuid, jsonb) to service_role;
grant execute on function public.set_topic_weights(uuid, jsonb) to service_role;
