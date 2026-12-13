-- =====================================================================
-- Phase 2 / migration 3: starting data. Everything here is editable later
-- from the admin panel; nothing about the NUST format is hard-coded in the app.
-- Topics are created by the question import script (Phase 3), which also sets
-- each topic's default_weight from the *_weightage.json files.
-- =====================================================================

insert into public.exams (slug, name) values
  ('net-engineering', 'NUST NET Engineering');

insert into public.subjects (slug, name, code, has_latex) values
  ('mathematics', 'Mathematics', 'MATH', true),
  ('physics',     'Physics',     'PHY',  false),
  ('english',     'English',     'ENG',  false);

insert into public.exam_subjects (exam_id, subject_id, sort_order)
select e.id, s.id, x.sort_order
from public.exams e
join (values ('mathematics', 1), ('physics', 2), ('english', 3)) as x (slug, sort_order) on true
join public.subjects s on s.slug = x.slug
where e.slug = 'net-engineering';

insert into public.settings (key, value, is_public) values
  ('leaderboard_enabled',        'false', true),
  ('payments_enabled',           'false', true),
  ('signups_enabled',            'true',  true),
  ('answer_save_grace_seconds',  '10',    false),
  ('percentile_min_attempts',    '30',    false),
  ('recent_question_window_days','30',    false);

-- Default difficulty mix (about 5% of the bank is "hard"; selection falls back
-- to neighbouring difficulties when a topic runs short).
-- topic_distribution null = use topics.default_weight (from the weightage files).
insert into public.test_templates
  (exam_id, slug, code, name, description, type, duration_minutes, sections, marking_scheme, is_published, is_free, sort_order)
select e.id, t.slug, t.code, t.name, t.description, t.type::public.template_type, t.duration, t.sections::jsonb,
       '{"correct": 1, "wrong": 0, "unanswered": 0}'::jsonb, true, true, t.sort_order
from public.exams e
cross join (values
  ('net-engineering-full-mock', 'MOCK-01', 'NET Engineering Full Mock',
   '200 MCQs in 180 minutes: Mathematics 100, Physics 60, English 40. No negative marking.',
   'full_mock', 180,
   '[{"subject":"mathematics","count":100,"topic_distribution":null,"topics":null,"difficulty_mix":{"easy":0.4,"medium":0.5,"hard":0.1}},
     {"subject":"physics","count":60,"topic_distribution":null,"topics":null,"difficulty_mix":{"easy":0.4,"medium":0.5,"hard":0.1}},
     {"subject":"english","count":40,"topic_distribution":null,"topics":null,"difficulty_mix":{"easy":0.4,"medium":0.5,"hard":0.1}}]',
   1),
  ('net-engineering-half-mock', 'HALF-01', 'NET Engineering Half Mock',
   '100 MCQs in 90 minutes: Mathematics 50, Physics 30, English 20.',
   'full_mock', 90,
   '[{"subject":"mathematics","count":50,"topic_distribution":null,"topics":null,"difficulty_mix":{"easy":0.4,"medium":0.5,"hard":0.1}},
     {"subject":"physics","count":30,"topic_distribution":null,"topics":null,"difficulty_mix":{"easy":0.4,"medium":0.5,"hard":0.1}},
     {"subject":"english","count":20,"topic_distribution":null,"topics":null,"difficulty_mix":{"easy":0.4,"medium":0.5,"hard":0.1}}]',
   2),
  ('mathematics-test', 'MATH-01', 'Mathematics Test',
   '100 Mathematics MCQs in 90 minutes.', 'subject', 90,
   '[{"subject":"mathematics","count":100,"topic_distribution":null,"topics":null,"difficulty_mix":{"easy":0.4,"medium":0.5,"hard":0.1}}]',
   3),
  ('physics-test', 'PHY-01', 'Physics Test',
   '60 Physics MCQs in 54 minutes.', 'subject', 54,
   '[{"subject":"physics","count":60,"topic_distribution":null,"topics":null,"difficulty_mix":{"easy":0.4,"medium":0.5,"hard":0.1}}]',
   4),
  ('english-test', 'ENG-01', 'English Test',
   '40 English MCQs in 36 minutes.', 'subject', 36,
   '[{"subject":"english","count":40,"topic_distribution":null,"topics":null,"difficulty_mix":{"easy":0.4,"medium":0.5,"hard":0.1}}]',
   5)
) as t (slug, code, name, description, type, duration, sections, sort_order)
where e.slug = 'net-engineering';
