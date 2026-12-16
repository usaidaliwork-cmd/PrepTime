-- Topic restructure to match the FSc chapters NET draws on
-- (see reports/NET Maths and Physics analysis.md).
--
-- Maths
--   * "Analytic Geometry" is renamed "Straight Lines" (FSc Part-II ch. 4).
--   * New "Conic Sections" (circles, parabola, ellipse, hyperbola; FSc Part-II ch. 6).
--     76 existing questions move there.
--   * New "Linear Programming" and "Matric Basics" (empty until new questions arrive;
--     the test engine skips topics with no questions).
-- Physics
--   * "Fluids & Thermal Physics" is split: it is renamed "Fluid Dynamics" and the
--     34 heat / gas-law / thermodynamics questions move to new "Heat & Thermodynamics".
--   * "Solid State" is merged into "Electronics & Communication", renamed
--     "Electronics & Solid State"; the empty Solid State topic is removed and any
--     student topic stats are merged into the new topic.
-- All versions of a moved question move with it. Student topic stats stay with the
-- renamed topics (a handful of rows; not split per question).
--
-- On a database without the imported bank (e.g. a fresh test database) the old
-- topics do not exist and nothing is created.
--
-- NOTE: do not re-run scripts/import-questions.ts against the original bank after
-- this; it would re-create the old topic names (empty).

do $$
declare
  v_math uuid;
  v_phy  uuid;
  v_old  uuid;
  v_new  uuid;
begin
  select id into v_math from public.subjects where lower(name) = 'mathematics';
  select id into v_phy  from public.subjects where lower(name) = 'physics';

  -- ---------- Maths ----------
  if v_math is not null then
    update public.topics set name = 'Straight Lines'
      where subject_id = v_math and parent_topic_id is null and name = 'Analytic Geometry';
    select id into v_old from public.topics
      where subject_id = v_math and parent_topic_id is null and name = 'Straight Lines';
  end if;

  if v_math is not null and v_old is not null then
    insert into public.topics (subject_id, name, sort_order)
      select v_math, n, 0 from unnest(array['Conic Sections', 'Linear Programming', 'Matric Basics']) n
      where not exists (select 1 from public.topics t
                        where t.subject_id = v_math and t.parent_topic_id is null and lower(t.name) = lower(n));
    select id into v_new from public.topics
      where subject_id = v_math and parent_topic_id is null and name = 'Conic Sections';

    begin
      update public.questions set topic_id = v_new
        where subject_id = v_math and topic_id = v_old and external_id in (
          'MATH-AG-1003', 'MATH-AG-1007', 'MATH-AG-1008', 'MATH-AG-1011', 'MATH-AG-1013', 'MATH-AG-1014',
          'MATH-AG-1017', 'MATH-AG-1029', 'MATH-AG-1033', 'MATH-AG-1034', 'MATH-AG-1039', 'MATH-AG-1040',
          'MATH-AG-1045', 'MATH-AG-1047', 'MATH-AG-1048', 'MATH-AG-1049', 'MATH-AG-1059', 'MATH-AG-1061',
          'MATH-AG-1067', 'MATH-AG-1068', 'MATH-AG-1075', 'MATH-AG-1076', 'MATH-AG-1079', 'MATH-AG-1081',
          'MATH-AG-1083', 'MATH-AG-1084', 'MATH-AG-1088', 'MATH-AG-1098', 'MATH-AG-1100', 'MATH-AG-1101',
          'MATH-AG-1102', 'MATH-AG-1104', 'MATH-AG-1112', 'MATH-AG-1116', 'MATH-AG-1118', 'MATH-AG-1119',
          'MATH-AG-1120', 'MATH-AG-1127', 'MATH-AG-1129', 'MATH-AG-1130', 'MATH-AG-1132', 'MATH-AG-1133',
          'MATH-AG-1136', 'MATH-AG-1139', 'MATH-AG-1142', 'MATH-AG-1147', 'MATH-AG-1148', 'MATH-AG-1150',
          'MATH-AG-1151', 'MATH-AG-1154', 'MATH-AG-1158', 'MATH-AG-1159', 'MATH-AG-1169', 'MATH-AG-1172',
          'MATH-AG-1174', 'MATH-AG-1175', 'MATH-AG-1178', 'MATH-AG-1179', 'MATH-AG-1181', 'MATH-AG-1182',
          'MATH-AG-1184', 'MATH-AG-1185', 'MATH-AG-1187', 'MATH-AG-1188', 'MATH-AG-1193', 'MATH-AG-1200',
          'MATH-AG-1203', 'MATH-AG-1206', 'MATH-AG-1207', 'MATH-AG-1208', 'MATH-AG-1211', 'MATH-AG-1214',
          'MATH-AG-1222', 'MATH-AG-1228', 'MATH-AG-1231', 'MATH-AG-1234');
    end;

    perform public.set_topic_weights(v_math, '{
      "Straight Lines": 6, "Conic Sections": 9, "Linear Programming": 3, "Matric Basics": 4
    }'::jsonb);
  end if;

  -- ---------- Physics ----------
  if v_phy is not null then
    -- Fluids & Thermal -> Fluid Dynamics + Heat & Thermodynamics
    update public.topics set name = 'Fluid Dynamics'
      where subject_id = v_phy and parent_topic_id is null and name = 'Fluids & Thermal Physics';
    select id into v_old from public.topics
      where subject_id = v_phy and parent_topic_id is null and name = 'Fluid Dynamics';
  end if;

  if v_phy is not null and v_old is not null then
    insert into public.topics (subject_id, name, sort_order)
      select v_phy, 'Heat & Thermodynamics', 0
      where not exists (select 1 from public.topics t
                        where t.subject_id = v_phy and t.parent_topic_id is null
                          and lower(t.name) = 'heat & thermodynamics');
    select id into v_new from public.topics
      where subject_id = v_phy and parent_topic_id is null and name = 'Heat & Thermodynamics';

    begin
      update public.questions set topic_id = v_new
        where subject_id = v_phy and topic_id = v_old and external_id in (
          'PHY-FT-1003', 'PHY-FT-1004', 'PHY-FT-1006', 'PHY-FT-1007', 'PHY-FT-1009', 'PHY-FT-1010',
          'PHY-FT-1011', 'PHY-FT-1013', 'PHY-FT-1015', 'PHY-FT-1016', 'PHY-FT-1017', 'PHY-FT-1018',
          'PHY-FT-1020', 'PHY-FT-1022', 'PHY-FT-1023', 'PHY-FT-1024', 'PHY-FT-1025', 'PHY-FT-1026',
          'PHY-FT-1031', 'PHY-FT-1033', 'PHY-FT-1035', 'PHY-FT-1039', 'PHY-FT-1040', 'PHY-FT-1043',
          'PHY-FT-1046', 'PHY-FT-1048', 'PHY-FT-1052', 'PHY-FT-1053', 'PHY-FT-1054', 'PHY-FT-1055',
          'PHY-FT-1056', 'PHY-FT-1057', 'PHY-FT-1058', 'PHY-FT-1059');
    end;
  end if;

  if v_phy is not null then

    -- Solid State -> Electronics & Solid State
    update public.topics set name = 'Electronics & Solid State'
      where subject_id = v_phy and parent_topic_id is null and name = 'Electronics & Communication';
    select id into v_new from public.topics
      where subject_id = v_phy and parent_topic_id is null and name = 'Electronics & Solid State';
    select id into v_old from public.topics
      where subject_id = v_phy and parent_topic_id is null and name = 'Solid State';

    if v_old is not null and v_new is not null then
      update public.questions set topic_id = v_new where topic_id = v_old;

      insert into public.user_topic_stats
        (user_id, topic_id, subtopic, attempted, correct, total_time_seconds, history, updated_at)
      select user_id, v_new, subtopic, attempted, correct, total_time_seconds, history, updated_at
        from public.user_topic_stats where topic_id = v_old
      on conflict (user_id, topic_id, subtopic) do update set
        attempted          = public.user_topic_stats.attempted + excluded.attempted,
        correct            = public.user_topic_stats.correct + excluded.correct,
        total_time_seconds = public.user_topic_stats.total_time_seconds + excluded.total_time_seconds,
        history            = public.user_topic_stats.history || excluded.history,
        updated_at         = greatest(public.user_topic_stats.updated_at, excluded.updated_at);

      delete from public.topics where id = v_old;
    end if;

    perform public.set_topic_weights(v_phy, '{
      "Fluid Dynamics": 1, "Heat & Thermodynamics": 4, "Electronics & Solid State": 3
    }'::jsonb);
  end if;
end;
$$;
