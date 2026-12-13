-- =====================================================================
-- Phase 6: results, review and focused practice.
--
--   get_attempt_review(id)       questions with the student's answer, the
--                                correct answer and the solution: ONLY for the
--                                student's own, finished attempt
--   get_attempt_percentile(id)   how the score compares with everyone who took
--                                the same test (once enough people have)
--   start_focus_practice(...)    "Practice this topic": favours questions the
--                                student has not seen or got wrong
-- =====================================================================

-- ---------- Review (answers and solutions after the test) -----------
create function public.get_attempt_review(p_attempt_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  a      public.attempts;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  perform public._expire_overdue(v_user);

  select * into a from public.attempts where id = p_attempt_id and user_id = v_user;
  if not found then
    raise exception 'attempt_not_found';
  end if;
  -- the whole point: no answers while the test is still running
  if a.status = 'in_progress' then
    raise exception 'attempt_in_progress';
  end if;

  return jsonb_build_object(
    'id', a.id,
    'status', a.status,
    'name', a.template_snapshot ->> 'name',
    'code', a.template_snapshot ->> 'code',
    'sections', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'index', e.i - 1,
               'name', e.sec ->> 'subject_name',
               'subject', e.sec ->> 'subject') order by e.i), '[]')
      from jsonb_array_elements(a.template_snapshot -> 'sections') with ordinality as e (sec, i)),
    'questions', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'position', aq.position,
               'section_index', aq.section_index,
               'external_id', q.external_id,
               'topic_id', q.topic_id,
               'topic', t.name,
               'subtopic', q.subtopic,
               'difficulty', q.difficulty,
               'text', q.question_text,
               'options', jsonb_build_array(
                  q.options -> aq.option_order[1]::int, q.options -> aq.option_order[2]::int,
                  q.options -> aq.option_order[3]::int, q.options -> aq.option_order[4]::int),
               'has_latex', q.has_latex,
               'selected', case when r.selected_option is null then null
                                else array_position(aq.option_order, r.selected_option) - 1 end,
               'correct', array_position(aq.option_order, k.correct_option) - 1,
               'solution', k.solution,
               'marked', coalesce(r.is_marked_for_review, false),
               'time_spent', coalesce(r.time_spent_seconds, 0))
               order by aq.position), '[]')
      from public.attempt_questions aq
      join public.questions q on q.id = aq.question_id
      join public.topics t on t.id = q.topic_id
      join public.question_keys k on k.question_id = q.id
      left join public.responses r on r.attempt_id = aq.attempt_id and r.question_id = aq.question_id
      where aq.attempt_id = a.id));
end;
$$;

-- ---------- Percentile ------------------------------------------------
-- Share of finished attempts of the same test that scored lower (ties count
-- half). Only each student's FIRST finished attempt of the test counts, so
-- retakes do not skew it. Null until percentile_min_attempts students took it.
-- Returns only numbers, never anyone else's details.
create function public.get_attempt_percentile(p_attempt_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user   uuid := auth.uid();
  a        public.attempts;
  v_min    int := public._setting_int('percentile_min_attempts', 30);
  v_n      int;
  v_below  int;
  v_equal  int;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  select * into a from public.attempts where id = p_attempt_id and user_id = v_user;
  if not found then
    raise exception 'attempt_not_found';
  end if;
  if a.status = 'in_progress' or a.template_id is null or a.max_score is null or a.max_score = 0 then
    return jsonb_build_object('percentile', null, 'compared', 0, 'needed', v_min);
  end if;

  with firsts as (
    select distinct on (user_id) user_id, score / nullif(max_score, 0) as ratio
    from public.attempts
    where template_id = a.template_id and status <> 'in_progress' and max_score > 0
    order by user_id, started_at
  )
  select count(*),
         count(*) filter (where ratio < a.score / a.max_score),
         count(*) filter (where ratio = a.score / a.max_score)
    into v_n, v_below, v_equal
  from firsts;

  if v_n < v_min then
    return jsonb_build_object('percentile', null, 'compared', v_n, 'needed', v_min);
  end if;
  return jsonb_build_object(
    'percentile', round((v_below + v_equal / 2.0) * 100 / v_n),
    'compared', v_n,
    'needed', v_min);
end;
$$;

-- ---------- Preset questions in a snapshot section --------------------
-- Same as before, except a section may carry "question_ids" chosen in
-- advance (focused practice); those are used as they are.
create or replace function public._create_attempt(p_user uuid, p_template_id uuid, p_snapshot jsonb)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_attempt  uuid;
  v_seen     text[];
  v_section  jsonb;
  v_ids      uuid[];
  v_position int := 0;
  v_index    int;
  v_topics   text[];
begin
  select coalesce(array_agg(distinct q.external_id), '{}') into v_seen
  from public.attempts a
  join public.attempt_questions aq on aq.attempt_id = a.id
  join public.questions q on q.id = aq.question_id
  where a.user_id = p_user
    and a.started_at > now() - make_interval(days => public._setting_int('recent_question_window_days', 30));

  insert into public.attempts (user_id, template_id, template_snapshot, started_at, ends_at)
  values (p_user, p_template_id, p_snapshot - 'preset', now(),
          now() + make_interval(mins => (p_snapshot ->> 'duration_minutes')::int))
  returning id into v_attempt;

  for v_index in 0 .. jsonb_array_length(p_snapshot -> 'sections') - 1 loop
    v_section := p_snapshot -> 'sections' -> v_index;
    if jsonb_typeof(p_snapshot -> 'preset' -> v_index) = 'array' then
      select coalesce(array_agg(x::uuid order by random()), '{}') into v_ids
      from jsonb_array_elements_text(p_snapshot -> 'preset' -> v_index) as x;
    else
      v_topics := case when jsonb_typeof(v_section -> 'topics') = 'array'
                       then array(select jsonb_array_elements_text(v_section -> 'topics'))
                       else null end;
      v_ids := public._pick_section_questions(
        (v_section ->> 'subject_id')::uuid,
        (v_section ->> 'count')::int,
        v_topics,
        case when jsonb_typeof(v_section -> 'topic_distribution') = 'object'
             then v_section -> 'topic_distribution' else null end,
        coalesce(v_section -> 'difficulty_mix', '{}'),
        v_seen);
    end if;

    insert into public.attempt_questions (attempt_id, question_id, position, section_index, option_order)
    select v_attempt, x.id, v_position + (x.ord - 1)::int, v_index,
           (select array_agg(o order by random())
              from unnest('{0,1,2,3}'::smallint[]) as o where x.id is not null)
    from unnest(v_ids) with ordinality as x (id, ord);

    v_position := v_position + cardinality(v_ids);
  end loop;

  if v_position = 0 then
    raise exception 'no_questions';
  end if;
  return v_attempt;
end;
$$;
revoke all on function public._create_attempt(uuid, uuid, jsonb) from public;

-- ---------- Focused practice ("Practice this topic") ------------------
-- Picks p_count (10–20) questions from one topic (optionally one subtopic).
-- Order of preference:
--   1. never seen, or answered wrong the last time
--   2. seen but left unanswered
--   3. answered correctly before
-- with random order inside each group.
create function public.start_focus_practice(p_topic_id uuid, p_subtopic text, p_count int)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user  uuid := public._require_student();
  t       public.topics;
  s       public.subjects;
  v_ids   uuid[];
  v_count int;
begin
  if p_count is null or p_count < 10 or p_count > 20 or char_length(coalesce(p_subtopic, '')) > 200 then
    raise exception 'invalid_input';
  end if;
  select * into t from public.topics where id = p_topic_id;
  if not found then
    raise exception 'invalid_input';
  end if;
  select * into s from public.subjects where id = t.subject_id and is_active;
  if not found then
    raise exception 'invalid_input';
  end if;

  with history as (
    -- the student's latest answer to each question (any version), finished attempts only
    select distinct on (q.external_id) q.external_id,
           r.selected_option is not null as answered,
           r.selected_option = k.correct_option as correct
    from public.attempts a
    join public.attempt_questions aq on aq.attempt_id = a.id
    join public.questions q on q.id = aq.question_id
    join public.question_keys k on k.question_id = q.id
    left join public.responses r on r.attempt_id = aq.attempt_id and r.question_id = aq.question_id
    where a.user_id = v_user and a.status <> 'in_progress'
    order by q.external_id, a.started_at desc
  )
  select coalesce(array_agg(id), '{}') into v_ids
  from (
    select q.id
    from public.questions q
    left join history h on h.external_id = q.external_id
    where q.topic_id = t.id and q.is_current and q.is_active
      and (p_subtopic is null or p_subtopic = '' or q.subtopic = p_subtopic)
    order by case
               when h.external_id is null or (h.answered and not h.correct) then 0
               when not h.answered then 1
               else 2
             end,
             random()
    limit p_count
  ) picked;

  v_count := cardinality(v_ids);
  if v_count = 0 then
    raise exception 'no_questions';
  end if;

  perform public._check_open_attempts(v_user);
  return public._create_attempt(v_user, null, jsonb_build_object(
    'template_id', null, 'slug', null, 'code', 'PRACTICE',
    'name', case when coalesce(p_subtopic, '') = '' then t.name else t.name || ': ' || p_subtopic end || ' Practice',
    'type', 'topic',
    'duration_minutes', greatest(1, ceil(v_count * 54 / 60.0)::int),
    'marking_scheme', '{"correct": 1, "wrong": 0, "unanswered": 0}'::jsonb,
    'focus', jsonb_build_object('topic_id', t.id, 'subtopic', nullif(p_subtopic, '')),
    'sections', jsonb_build_array(jsonb_build_object(
      'subject', s.slug, 'subject_id', s.id, 'subject_name', s.name, 'has_latex', s.has_latex,
      'count', v_count, 'topics', jsonb_build_array(t.name), 'topic_distribution', null,
      'difficulty_mix', null)),
    'preset', jsonb_build_array(to_jsonb(v_ids))));
end;
$$;

-- ---------- Who may call what ----------------------------------------
revoke all on function public.get_attempt_review(uuid) from public;
revoke all on function public.get_attempt_percentile(uuid) from public;
revoke all on function public.start_focus_practice(uuid, text, int) from public;
grant execute on function public.get_attempt_review(uuid) to authenticated;
grant execute on function public.get_attempt_percentile(uuid) to authenticated;
grant execute on function public.start_focus_practice(uuid, text, int) to authenticated;
