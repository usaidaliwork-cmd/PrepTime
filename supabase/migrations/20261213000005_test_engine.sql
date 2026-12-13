-- =====================================================================
-- Phase 5: the test engine.
--
-- Everything that matters for fairness runs here, in the database, never in
-- the browser:
--   * picking the questions of an attempt (template sections, topic weights,
--     difficulty mix, avoiding questions the student saw recently)
--   * the time limit (ends_at is set here; late answers are rejected)
--   * saving answers (only into the student's own, still-open attempt)
--   * grading (correct answers never leave the database during a test)
--
-- Students call only the five functions granted at the bottom. Each one finds
-- the student from their login (auth.uid()) and checks ownership itself.
-- Errors are raised with short codes (e.g. 'attempt_closed') that the app
-- turns into friendly messages.
-- =====================================================================

-- ---------- Small helpers --------------------------------------------
create function public._setting_int(p_key text, p_default int)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select (value #>> '{}')::int from public.settings where key = p_key), p_default);
$$;

-- The one place that decides whether a student may take a template.
-- Today: published and free. Later (payments): or a valid entitlement.
create function public.can_access_template(p_user uuid, p_template_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.test_templates t
    where t.id = p_template_id
      and t.is_published
      and (
        t.is_free
        or (t.required_product is not null and exists (
              select 1 from public.entitlements e
              where e.user_id = p_user
                and e.product_slug = t.required_product
                and e.valid_from <= now()
                and (e.valid_until is null or e.valid_until > now())))
      )
  );
$$;

-- ---------- Question selection for one section ------------------------
-- Returns the chosen question ids in random order.
--   p_topic_names   null = every topic of the subject; otherwise only these
--   p_distribution  { "<topic name>": weight } or null
--                   null + no topic list = topics.default_weight (weightage files)
--                   null + a topic list  = equal shares
--   p_mix           { "easy": 0.4, "medium": 0.5, "hard": 0.1 } (any scale)
--   p_seen          external ids the student saw recently (picked last)
--
-- 1. Each topic gets a share of p_count (largest-remainder rounding).
-- 2. Each topic's questions are spread over easy/medium/hard by the mix,
--    using systematic sampling so small topics still get some hard questions
--    on average and the section total follows the mix closely.
-- 3. If a topic has too few questions of a difficulty, it is topped up from
--    the same topic's other difficulties, then from any allowed topic.
create function public._pick_section_questions(
  p_subject_id   uuid,
  p_count        int,
  p_topic_names  text[],
  p_distribution jsonb,
  p_mix          jsonb,
  p_seen         text[]
)
returns uuid[]
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_easy    numeric := greatest(coalesce((p_mix ->> 'easy')::numeric, 0), 0);
  v_medium  numeric := greatest(coalesce((p_mix ->> 'medium')::numeric, 0), 0);
  v_hard    numeric := greatest(coalesce((p_mix ->> 'hard')::numeric, 0), 0);
  v_total   numeric;
  v_allowed uuid[];
  v_topics  uuid[];
  v_quotas  int[];
  v_picked  uuid[] := '{}';
  v_more    uuid[];
begin
  if p_count is null or p_count < 1 then
    return v_picked;
  end if;

  v_total := v_easy + v_medium + v_hard;
  if v_total <= 0 then
    v_easy := 1; v_medium := 1; v_hard := 1; v_total := 3;
  end if;
  v_easy := v_easy / v_total;
  v_medium := v_medium / v_total;

  -- Topics that may be used, and each one's quota.
  with allowed as (
    select t.id,
           case
             when p_distribution is not null then coalesce((
               select (d.value #>> '{}')::numeric
               from jsonb_each(p_distribution) d
               where lower(d.key) = lower(t.name)), 0)
             when p_topic_names is not null then 1
             else t.default_weight
           end as weight
    from public.topics t
    where t.subject_id = p_subject_id
      and (p_topic_names is null
           or lower(t.name) = any (select lower(n) from unnest(p_topic_names) n))
      and exists (select 1 from public.questions q
                  where q.topic_id = t.id and q.is_current and q.is_active)
  ),
  shares as (
    select id,
           case when sum(weight) over () > 0 then greatest(weight, 0) / sum(weight) over ()
                else 1.0 / count(*) over () end as share
    from allowed
  ),
  floors as (
    select id, floor(share * p_count)::int as base, share * p_count - floor(share * p_count) as rest
    from shares
  ),
  quotas as (
    select id,
           base + case when row_number() over (order by rest desc, random())
                            <= p_count - sum(base) over () then 1 else 0 end as quota
    from floors
  )
  select coalesce(array_agg(id), '{}'),
         coalesce(array_agg(id) filter (where quota > 0), '{}'),
         coalesce(array_agg(quota) filter (where quota > 0), '{}')
    into v_allowed, v_topics, v_quotas
  from quotas;

  if cardinality(v_allowed) = 0 then
    return v_picked;
  end if;

  -- Step 1: per topic and difficulty.
  with topic_quota as (
    select x.id, x.quota, random() as offset_
    from unnest(v_topics, v_quotas) as x (id, quota)
  ),
  slots as (
    select tq.id as topic_id,
           ((s.k - 1) + tq.offset_) / tq.quota as pos
    from topic_quota tq
    cross join lateral generate_series(1, tq.quota) as s (k)
  ),
  wanted as (
    select topic_id,
           (case when pos < v_easy then 'easy'
                 when pos < v_easy + v_medium then 'medium'
                 else 'hard' end)::public.difficulty as difficulty,
           count(*) as n
    from slots
    group by 1, 2
  ),
  candidates as (
    select q.id, q.topic_id, q.difficulty,
           row_number() over (partition by q.topic_id, q.difficulty
                              order by (q.external_id = any (p_seen)), random()) as rn
    from public.questions q
    where q.subject_id = p_subject_id and q.is_current and q.is_active
      and q.topic_id = any (v_topics)
  )
  select coalesce(array_agg(c.id), '{}') into v_picked
  from candidates c
  join wanted w on w.topic_id = c.topic_id and w.difficulty = c.difficulty
  where c.rn <= w.n;

  -- Step 2: top up topics that ran short, from the same topic.
  with topic_quota as (
    select x.id, x.quota from unnest(v_topics, v_quotas) as x (id, quota)
  ),
  have as (
    select q.topic_id, count(*) as n
    from public.questions q where q.id = any (v_picked)
    group by 1
  ),
  need as (
    select tq.id, tq.quota - coalesce(h.n, 0) as missing
    from topic_quota tq left join have h on h.topic_id = tq.id
    where tq.quota - coalesce(h.n, 0) > 0
  ),
  candidates as (
    select q.id, q.topic_id,
           row_number() over (partition by q.topic_id
                              order by (q.external_id = any (p_seen)), random()) as rn
    from public.questions q
    join need on need.id = q.topic_id
    where q.subject_id = p_subject_id and q.is_current and q.is_active
      and not (q.id = any (v_picked))
  )
  select coalesce(array_agg(c.id), '{}') into v_more
  from candidates c join need n on n.id = c.topic_id
  where c.rn <= n.missing;
  v_picked := v_picked || v_more;

  -- Step 3: still short? Use any allowed topic.
  if cardinality(v_picked) < p_count then
    select coalesce(array_agg(id), '{}') into v_more
    from (
      select q.id
      from public.questions q
      where q.subject_id = p_subject_id and q.is_current and q.is_active
        and q.topic_id = any (v_allowed)
        and not (q.id = any (v_picked))
      order by (q.external_id = any (p_seen)), random()
      limit p_count - cardinality(v_picked)
    ) s;
    v_picked := v_picked || v_more;
  end if;

  -- Shuffle the question order.
  select coalesce(array_agg(x order by random()), '{}') into v_picked
  from unnest(v_picked) as x;
  return v_picked;
end;
$$;

-- ---------- Create an attempt from a template snapshot ----------------
create function public._create_attempt(p_user uuid, p_template_id uuid, p_snapshot jsonb)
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
  values (p_user, p_template_id, p_snapshot, now(),
          now() + make_interval(mins => (p_snapshot ->> 'duration_minutes')::int))
  returning id into v_attempt;

  for v_index in 0 .. jsonb_array_length(p_snapshot -> 'sections') - 1 loop
    v_section := p_snapshot -> 'sections' -> v_index;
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

    insert into public.attempt_questions (attempt_id, question_id, position, section_index, option_order)
    select v_attempt, x.id, v_position + (x.ord - 1)::int, v_index,
           -- correlated with x.id so every question gets its own random order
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

-- Section details copied into the snapshot (subject id, name, latex flag).
create function public._resolve_sections(p_sections jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_resolved jsonb;
begin
  select coalesce(jsonb_agg(
           e.sec || jsonb_build_object('subject_id', s.id, 'subject_name', s.name, 'has_latex', s.has_latex)
           order by e.ord), '[]')
    into v_resolved
  from jsonb_array_elements(p_sections) with ordinality as e (sec, ord)
  join public.subjects s on s.slug = e.sec ->> 'subject' and s.is_active
  where (e.sec ->> 'count')::int between 1 and 300;

  if jsonb_array_length(v_resolved) <> jsonb_array_length(p_sections) then
    raise exception 'template_invalid';
  end if;
  return v_resolved;
end;
$$;

-- ---------- Grading -------------------------------------------------
-- One row per question of the attempt with its outcome. Internal only.
create function public._attempt_outcomes(p_attempt_id uuid)
returns table (
  "position" int, section_index int, subject_id uuid, topic_id uuid, topic_name text,
  subtopic text, selected_option smallint, time_spent int, outcome text
)
language sql
stable
security definer
set search_path = ''
as $$
  select aq.position, aq.section_index, q.subject_id, q.topic_id, t.name, q.subtopic,
         r.selected_option, coalesce(r.time_spent_seconds, 0),
         case when r.selected_option is null then 'unanswered'
              when r.selected_option = k.correct_option then 'correct'
              else 'wrong' end
  from public.attempt_questions aq
  join public.questions q on q.id = aq.question_id
  join public.topics t on t.id = q.topic_id
  join public.question_keys k on k.question_id = q.id
  left join public.responses r on r.attempt_id = aq.attempt_id and r.question_id = aq.question_id
  where aq.attempt_id = p_attempt_id;
$$;

-- Grade once, store the result, update the student's topic stats.
-- Does nothing if the attempt is already finished.
create function public._grade_attempt(p_attempt_id uuid, p_status public.attempt_status)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  a         public.attempts;
  v_correct numeric;
  v_wrong   numeric;
  v_blank   numeric;
  v_summary jsonb;
  v_score   numeric;
  v_max     numeric;
begin
  select * into a from public.attempts where id = p_attempt_id for update;
  if not found or a.status <> 'in_progress' then
    return;
  end if;

  v_correct := coalesce((a.template_snapshot -> 'marking_scheme' ->> 'correct')::numeric, 1);
  v_wrong   := coalesce((a.template_snapshot -> 'marking_scheme' ->> 'wrong')::numeric, 0);
  v_blank   := coalesce((a.template_snapshot -> 'marking_scheme' ->> 'unanswered')::numeric, 0);

  with o as (select * from public._attempt_outcomes(p_attempt_id)),
  totals as (
    select count(*) as total,
           count(*) filter (where outcome = 'correct') as correct,
           count(*) filter (where outcome = 'wrong') as wrong,
           count(*) filter (where outcome = 'unanswered') as unanswered,
           coalesce(sum(time_spent), 0) as seconds
    from o
  ),
  sections as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'index', section_index,
             'subject', a.template_snapshot -> 'sections' -> section_index ->> 'subject',
             'name', a.template_snapshot -> 'sections' -> section_index ->> 'subject_name',
             'total', total, 'correct', correct, 'wrong', wrong, 'unanswered', unanswered,
             'score', correct * v_correct + wrong * v_wrong + unanswered * v_blank,
             'max_score', total * v_correct,
             'time_spent_seconds', seconds) order by section_index), '[]') as j
    from (
      select section_index, count(*) as total,
             count(*) filter (where outcome = 'correct') as correct,
             count(*) filter (where outcome = 'wrong') as wrong,
             count(*) filter (where outcome = 'unanswered') as unanswered,
             coalesce(sum(time_spent), 0) as seconds
      from o group by section_index
    ) s
  ),
  subtopics as (
    select topic_id, jsonb_agg(jsonb_build_object(
             'name', subtopic, 'total', total, 'correct', correct, 'wrong', wrong,
             'unanswered', unanswered, 'time_spent_seconds', seconds) order by subtopic) as j
    from (
      select topic_id, subtopic, count(*) as total,
             count(*) filter (where outcome = 'correct') as correct,
             count(*) filter (where outcome = 'wrong') as wrong,
             count(*) filter (where outcome = 'unanswered') as unanswered,
             coalesce(sum(time_spent), 0) as seconds
      from o group by topic_id, subtopic
    ) s
    group by topic_id
  ),
  topics as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'topic_id', t.topic_id, 'name', t.topic_name, 'section_index', t.section_index,
             'total', t.total, 'correct', t.correct, 'wrong', t.wrong, 'unanswered', t.unanswered,
             'time_spent_seconds', t.seconds, 'subtopics', st.j)
             order by t.section_index, t.topic_name), '[]') as j
    from (
      select topic_id, topic_name, min(section_index) as section_index, count(*) as total,
             count(*) filter (where outcome = 'correct') as correct,
             count(*) filter (where outcome = 'wrong') as wrong,
             count(*) filter (where outcome = 'unanswered') as unanswered,
             coalesce(sum(time_spent), 0) as seconds
      from o group by topic_id, topic_name
    ) t
    join subtopics st on st.topic_id = t.topic_id
  ),
  slowest as (
    select coalesce(jsonb_agg(jsonb_build_object('position', position, 'seconds', time_spent)
             order by time_spent desc, position), '[]') as j
    from (select position, time_spent from o where time_spent > 0
          order by time_spent desc, position limit 5) s
  ),
  too_fast as (
    -- answered wrong in under 15 seconds: probably a guess or a misread
    select coalesce(jsonb_agg(position order by position), '[]') as j
    from o where outcome = 'wrong' and time_spent < 15
  )
  select jsonb_build_object(
           'version', 1,
           'total', totals.total, 'correct', totals.correct, 'wrong', totals.wrong,
           'unanswered', totals.unanswered,
           'score', totals.correct * v_correct + totals.wrong * v_wrong + totals.unanswered * v_blank,
           'max_score', totals.total * v_correct,
           'time_spent_seconds', totals.seconds,
           'avg_time_seconds', case when totals.total > 0
                                    then round(totals.seconds::numeric / totals.total, 1) else 0 end,
           'sections', sections.j,
           'topics', topics.j,
           'slowest', slowest.j,
           'too_fast_wrong', too_fast.j),
         totals.correct * v_correct + totals.wrong * v_wrong + totals.unanswered * v_blank,
         totals.total * v_correct
    into v_summary, v_score, v_max
  from totals, sections, topics, slowest, too_fast;

  v_summary := v_summary || jsonb_build_object(
    'percentage', case when v_max > 0 then round(v_score * 100 / v_max, 1) else 0 end);

  update public.attempts
     set status = p_status,
         submitted_at = case when p_status = 'expired' then least(clock_timestamp(), a.ends_at)
                             else clock_timestamp() end,
         score = v_score,
         max_score = v_max,
         result_summary = v_summary
   where id = p_attempt_id;

  -- Topic stats: one row per topic (subtopic '') and one per subtopic.
  -- Only answered questions count as "attempted".
  insert into public.user_topic_stats as s
    (user_id, topic_id, subtopic, attempted, correct, total_time_seconds, history, updated_at)
  select a.user_id, g.topic_id, g.subtopic, g.attempted, g.correct, g.seconds,
         jsonb_build_array(jsonb_build_object(
           'attempt_id', p_attempt_id, 'at', clock_timestamp(),
           'attempted', g.attempted, 'correct', g.correct)),
         now()
  from (
    select topic_id,
           case when grouping(subtopic) = 1 then '' else subtopic end as subtopic,
           grouping(subtopic) = 0 as is_subtopic_row,
           count(*) filter (where outcome <> 'unanswered') as attempted,
           count(*) filter (where outcome = 'correct') as correct,
           coalesce(sum(time_spent) filter (where outcome <> 'unanswered'), 0) as seconds
    from public._attempt_outcomes(p_attempt_id)
    group by grouping sets ((topic_id), (topic_id, subtopic))
  ) g
  where g.attempted > 0
    -- a question without a subtopic is already counted in the topic row
    and not (g.is_subtopic_row and g.subtopic = '')
  on conflict (user_id, topic_id, subtopic) do update
    set attempted = s.attempted + excluded.attempted,
        correct = s.correct + excluded.correct,
        total_time_seconds = s.total_time_seconds + excluded.total_time_seconds,
        -- keep the latest 100 entries for trend charts
        history = (select coalesce(jsonb_agg(e order by i), '[]')
                   from jsonb_array_elements(s.history || excluded.history) with ordinality as h (e, i)
                   where i > jsonb_array_length(s.history || excluded.history) - 100),
        updated_at = now();
end;
$$;

-- Grade every attempt whose time (plus grace) is over. p_user null = everyone.
create function public._expire_overdue(p_user uuid)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id    uuid;
  v_count int := 0;
  v_grace int := public._setting_int('answer_save_grace_seconds', 10);
begin
  for v_id in
    select id from public.attempts
    where status = 'in_progress'
      and ends_at + make_interval(secs => v_grace) < clock_timestamp()
      and (p_user is null or user_id = p_user)
  loop
    perform public._grade_attempt(v_id, 'expired');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- ---------- Student-facing functions ---------------------------------

-- Common checks: logged in, email verified, not too many open attempts.
create function public._require_student()
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  if not exists (select 1 from auth.users where id = v_user and email_confirmed_at is not null) then
    raise exception 'email_not_verified';
  end if;
  perform public._expire_overdue(v_user);
  return v_user;
end;
$$;

create function public._check_open_attempts(p_user uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.attempts
      where user_id = p_user and status = 'in_progress') >= 10 then
    raise exception 'too_many_open_attempts';
  end if;
end;
$$;

-- Start (or resume) a test from a template. Returns the attempt id.
create function public.start_attempt(p_template_id uuid)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user     uuid := public._require_student();
  t          public.test_templates;
  v_existing uuid;
begin
  if not public.can_access_template(v_user, p_template_id) then
    raise exception 'template_not_available';
  end if;
  select * into t from public.test_templates where id = p_template_id;

  -- An unfinished attempt of the same test is resumed, not restarted.
  select id into v_existing from public.attempts
   where user_id = v_user and template_id = p_template_id and status = 'in_progress'
   order by started_at desc limit 1;
  if v_existing is not null then
    return v_existing;
  end if;

  perform public._check_open_attempts(v_user);
  return public._create_attempt(v_user, t.id, jsonb_build_object(
    'template_id', t.id, 'slug', t.slug, 'code', t.code, 'name', t.name, 'type', t.type,
    'duration_minutes', t.duration_minutes, 'marking_scheme', t.marking_scheme,
    'sections', public._resolve_sections(t.sections)));
end;
$$;

-- Start a topic practice test the student designs: one subject, some (or all)
-- of its topics, 5 to 50 questions, a difficulty. 54 seconds per question,
-- the same pace as the real test.
create function public.start_practice(
  p_subject_id uuid, p_topic_ids uuid[], p_count int, p_difficulty text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user   uuid := public._require_student();
  s        public.subjects;
  v_names  text[];
  v_mix    jsonb;
begin
  if p_count is null or p_count < 5 or p_count > 50 then
    raise exception 'invalid_input';
  end if;
  v_mix := case p_difficulty
             when 'mixed'  then '{"easy": 0.4, "medium": 0.5, "hard": 0.1}'::jsonb
             when 'easy'   then '{"easy": 1}'::jsonb
             when 'medium' then '{"medium": 1}'::jsonb
             when 'hard'   then '{"hard": 1}'::jsonb
           end;
  if v_mix is null then
    raise exception 'invalid_input';
  end if;

  select * into s from public.subjects where id = p_subject_id and is_active;
  if not found then
    raise exception 'invalid_input';
  end if;

  if p_topic_ids is not null and cardinality(p_topic_ids) > 0 then
    select array_agg(name order by name) into v_names
    from public.topics where subject_id = s.id and id = any (p_topic_ids);
    if v_names is null or cardinality(v_names) <> cardinality(array(select distinct unnest(p_topic_ids))) then
      raise exception 'invalid_input';
    end if;
  end if;

  perform public._check_open_attempts(v_user);
  return public._create_attempt(v_user, null, jsonb_build_object(
    'template_id', null, 'slug', null, 'code', 'PRACTICE',
    'name', s.name || ' Practice', 'type', 'topic',
    'duration_minutes', greatest(1, ceil(p_count * 54 / 60.0)::int),
    'marking_scheme', '{"correct": 1, "wrong": 0, "unanswered": 0}'::jsonb,
    'difficulty', p_difficulty,
    'sections', jsonb_build_array(jsonb_build_object(
      'subject', s.slug, 'subject_id', s.id, 'subject_name', s.name, 'has_latex', s.has_latex,
      'count', p_count, 'topics', to_jsonb(v_names), 'topic_distribution', null,
      'difficulty_mix', v_mix))));
end;
$$;

-- Everything the exam screen needs, in one request. Never includes the
-- correct answers or solutions. Options come in this attempt's shuffled
-- order, and the student's answer is given as a position in that order.
create function public.get_attempt(p_attempt_id uuid)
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

  return jsonb_build_object(
    'id', a.id,
    'status', a.status,
    'name', a.template_snapshot ->> 'name',
    'code', a.template_snapshot ->> 'code',
    'type', a.template_snapshot ->> 'type',
    'marks_per_question', coalesce((a.template_snapshot -> 'marking_scheme' ->> 'correct')::numeric, 1),
    'started_at', a.started_at,
    'ends_at', a.ends_at,
    'server_now', clock_timestamp(),
    'sections', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'index', e.i - 1,
               'name', e.sec ->> 'subject_name',
               'subject', e.sec ->> 'subject',
               'has_latex', coalesce((e.sec ->> 'has_latex')::boolean, false),
               'count', (select count(*) from public.attempt_questions aq
                         where aq.attempt_id = a.id and aq.section_index = e.i - 1))
               order by e.i), '[]')
      from jsonb_array_elements(a.template_snapshot -> 'sections') with ordinality as e (sec, i)),
    'questions', case when a.status <> 'in_progress' then '[]'::jsonb else (
      select coalesce(jsonb_agg(jsonb_build_object(
               'position', aq.position,
               'section_index', aq.section_index,
               'text', q.question_text,
               'options', jsonb_build_array(
                  q.options -> aq.option_order[1]::int, q.options -> aq.option_order[2]::int,
                  q.options -> aq.option_order[3]::int, q.options -> aq.option_order[4]::int),
               'has_latex', q.has_latex,
               'selected', case when r.selected_option is null then null
                                else array_position(aq.option_order, r.selected_option) - 1 end,
               'marked', coalesce(r.is_marked_for_review, false),
               'time_spent', coalesce(r.time_spent_seconds, 0),
               'visited', r.attempt_id is not null)
               order by aq.position), '[]')
      from public.attempt_questions aq
      join public.questions q on q.id = aq.question_id
      left join public.responses r on r.attempt_id = aq.attempt_id and r.question_id = aq.question_id
      where aq.attempt_id = a.id) end);
end;
$$;

-- Save answers. p_items: [{ "position": 0, "selected": 2 | null, "marked": false,
-- "time": 37 }, ...] where "selected" is the option's place on screen and
-- "time" the total seconds spent on that question so far. Saving the same
-- item twice is harmless, so the browser can safely retry.
-- Returns { "ok": true } or { "ok": false, "closed": true } when time is up.
create function public.save_responses(p_attempt_id uuid, p_items jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  a       public.attempts;
  v_grace int := public._setting_int('answer_save_grace_seconds', 10);
  v_limit int;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 400 then
    raise exception 'invalid_input';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) it
    where jsonb_typeof(it) <> 'object'
       or jsonb_typeof(it -> 'position') is distinct from 'number'
       or (it ? 'selected' and jsonb_typeof(it -> 'selected') not in ('number', 'null'))
       or (jsonb_typeof(it -> 'selected') = 'number'
           and (it ->> 'selected') not in ('0', '1', '2', '3'))
       or (it ? 'marked' and jsonb_typeof(it -> 'marked') <> 'boolean')
       or (it ? 'time' and jsonb_typeof(it -> 'time') <> 'number')
  ) then
    raise exception 'invalid_input';
  end if;

  select * into a from public.attempts where id = p_attempt_id and user_id = v_user for share;
  if not found then
    raise exception 'attempt_not_found';
  end if;
  if a.status <> 'in_progress' then
    return jsonb_build_object('ok', false, 'closed', true);
  end if;
  if clock_timestamp() > a.ends_at + make_interval(secs => v_grace) then
    return jsonb_build_object('ok', false, 'closed', true);
  end if;

  v_limit := extract(epoch from (a.ends_at - a.started_at))::int;

  insert into public.responses as r
    (attempt_id, question_id, selected_option, is_marked_for_review, time_spent_seconds, updated_at)
  select a.id, aq.question_id,
         case when jsonb_typeof(it.e -> 'selected') = 'number'
              then aq.option_order[(it.e ->> 'selected')::int + 1] end,
         coalesce((it.e ->> 'marked')::boolean, false),
         least(greatest(coalesce(floor((it.e ->> 'time')::numeric)::int, 0), 0), v_limit),
         now()
  from (
    -- if a position appears twice, the last one wins
    select distinct on ((x.e ->> 'position')::numeric) x.e
    from jsonb_array_elements(p_items) with ordinality as x (e, n)
    order by (x.e ->> 'position')::numeric, x.n desc
  ) it
  join public.attempt_questions aq
    on aq.attempt_id = a.id and aq.position::numeric = (it.e ->> 'position')::numeric
  on conflict (attempt_id, question_id) do update
    set selected_option = excluded.selected_option,
        is_marked_for_review = excluded.is_marked_for_review,
        time_spent_seconds = greatest(r.time_spent_seconds, excluded.time_spent_seconds),
        updated_at = now();

  return jsonb_build_object('ok', true);
end;
$$;

-- Finish a test. Safe to call twice. Returns the final status.
create function public.submit_attempt(p_attempt_id uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  a       public.attempts;
  v_grace int := public._setting_int('answer_save_grace_seconds', 10);
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  select * into a from public.attempts where id = p_attempt_id and user_id = v_user;
  if not found then
    raise exception 'attempt_not_found';
  end if;
  if a.status = 'in_progress' then
    perform public._grade_attempt(a.id,
      case when clock_timestamp() > a.ends_at + make_interval(secs => v_grace)
           then 'expired' else 'submitted' end::public.attempt_status);
  end if;
  return (select status::text from public.attempts where id = a.id);
end;
$$;

-- For a scheduled job (service role only): close every overdue attempt.
create function public.expire_overdue_attempts()
returns int
language sql
volatile
security definer
set search_path = ''
as $$
  select public._expire_overdue(null);
$$;

-- ---------- Who may call what ----------------------------------------
-- Internal helpers: nobody calls these directly.
revoke all on function public._setting_int(text, int) from public;
revoke all on function public.can_access_template(uuid, uuid) from public;
revoke all on function public._pick_section_questions(uuid, int, text[], jsonb, jsonb, text[]) from public;
revoke all on function public._create_attempt(uuid, uuid, jsonb) from public;
revoke all on function public._resolve_sections(jsonb) from public;
revoke all on function public._attempt_outcomes(uuid) from public;
revoke all on function public._grade_attempt(uuid, public.attempt_status) from public;
revoke all on function public._expire_overdue(uuid) from public;
revoke all on function public._require_student() from public;
revoke all on function public._check_open_attempts(uuid) from public;

-- Students (logged in).
revoke all on function public.start_attempt(uuid) from public;
revoke all on function public.start_practice(uuid, uuid[], int, text) from public;
revoke all on function public.get_attempt(uuid) from public;
revoke all on function public.save_responses(uuid, jsonb) from public;
revoke all on function public.submit_attempt(uuid) from public;
grant execute on function public.start_attempt(uuid) to authenticated;
grant execute on function public.start_practice(uuid, uuid[], int, text) to authenticated;
grant execute on function public.get_attempt(uuid) to authenticated;
grant execute on function public.save_responses(uuid, jsonb) to authenticated;
grant execute on function public.submit_attempt(uuid) to authenticated;

-- Scheduled job.
revoke all on function public.expire_overdue_attempts() from public;
grant execute on function public.expire_overdue_attempts() to service_role;
