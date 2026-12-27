# PROJECT.md: NUST Entry Test Practice Website

Read this whole file before writing any code. It is the source of truth for this project. Keep it up to date: when a decision changes, update this file in the same commit.

## 1. What we are building

A website where students preparing for the NUST Entry Test (Engineering) can:
- create an account and log in
- take full-length, timed mock tests and shorter topic-wise practice tests
- have every attempt saved to their account
- get detailed feedback: score, section and topic breakdown, weak topics, time analysis, and a full review with solutions
- track their progress over time

Priorities, in order: **security, correctness, speed, ease of future customization, good looks**.

Most users are in Pakistan, on mid-range Android phones with mobile data. The site must be mobile-first and fast on 4G.

Payments are NOT part of this build, but the design must make them easy to add later (see section 10).

## 2. Tech stack (use exactly this unless I approve a change)

- **Next.js** (latest stable, App Router) with **TypeScript** (strict mode)
- **Tailwind CSS** for styling, with all colors, fonts and spacing defined in one theme config
- **Supabase**: Postgres database, Auth, Row Level Security, Storage for images
  - Project region: **Mumbai (ap-south-1)**, or the nearest available region to Pakistan
- **KaTeX** for rendering LaTeX in Mathematics questions (loaded only on pages that show math)
- **Zod** for validating all input on the server
- **Vercel** for hosting (free plan while in development)
- **Playwright** for end-to-end tests, **Vitest** for unit tests
- Git from day one, committing after every working step

Do not add other large libraries without asking me first.

**Setup decisions (Phase 1):**
- Next.js 16 (App Router, `cacheComponents` on), React 19, Tailwind CSS 4. Tailwind 4 has no `tailwind.config.js`: the single theme config is the `@theme` block in `src/app/globals.css`.
- Source code lives under `src/` (`src/app`, `src/components`, `src/features/*`, `src/lib`).
- Supabase via `@supabase/supabase-js` + `@supabase/ssr`; the Supabase CLI is a dev dependency (for migrations). `@electric-sql/pglite` (dev only) runs the migrations in memory for database tests.
- Environment variables are validated with Zod in `src/lib/env.ts`.

## 3. The question bank (already exists)

Location: `data/NUST_Question_Bank/` (I will copy it into the project).

| Subject | Questions | File |
|---|---|---|
| Mathematics | 3,000 | `mathematics/math_bank_3000.json` |
| Physics | 1,800 | `physics/physics_bank_1800.json` |
| English | 1,200 | `english/english_bank_1200.json` |

Each file is a JSON array. Each question looks like this:

```json
{
  "id": "MATH-TR-1001",
  "topic": "Trigonometry",
  "subtopic": "Arc length and sector area",
  "difficulty": "easy | medium | hard",
  "style": "Applied / word problem",   // present in Math and Physics only
  "question": "text",
  "options": ["...", "...", "...", "..."],
  "answer": "A | B | C | D",
  "solution": "text"
}
```

Facts about the data:
- IDs are unique. Every question has exactly 4 distinct options and a valid answer.
- Mathematics uses `$...$` LaTeX in question, options and solution. Physics and English are plain text.
- Some question stems repeat (e.g. "Choose the correct spelling:") with different options. These are NOT duplicates; keep them all.
- Difficulty is uneven: only about 5% are "hard". Test generation must handle this gracefully.
- A few topic labels may be wrong (e.g. some Physics questions with subtopic "geometry scaling" are filed under "Vectors & Measurements"). The admin panel must let me fix a question's topic easily.
- `*_weightage.json` files show topic weightage from real sample papers. Use them as the default topic distribution when generating full-length mocks.
- `topics/` and `samples/` folders are subsets of the main banks; import only the three main bank files.
- `website/index.html` is an old prototype that embeds all answers in the page. Do NOT reuse that approach. You may look at it for UI ideas only.
- Chemistry, IQ and other tests (e.g. ECAT) will be added later in the same JSON format, so nothing may assume only these three subjects exist.

**Changes after launch (16 Dec 2026)**, from `reports/NET Maths and Physics analysis.md`:
- **Mock topic mix (migration `…12_net_topic_weights.sql`):** full mocks, half mocks and subject tests no longer follow the `*_weightage.json` files. Maths per 100: Trigonometry 15, Straight Lines 6, Conic Sections 9, Differential 8, Integral 8, Functions 7, Sequences 6, Number Systems 5, Matrices 5, P&C/Probability 5, Vectors 5, Quadratics 4, Algebra 4, Binomial 4, Matric Basics 4, Linear Programming 3, Logic 2. Physics per 60: Waves 7, Modern 6, Electrostatics 5, Current 5, Magnetism & EMI 5, Kinematics 4, Dynamics 4, Work & Energy 4, Optics 4, Heat & Thermodynamics 4, Rotational 3, Vectors & Measurements 3, Electronics & Solid State 3, AC 2, Fluid Dynamics 1. Weights are relative; topics with no questions are skipped.
- **Topics (migration `…13_topic_restructure.sql`):** "Analytic Geometry" became "Straight Lines" (164) and "Conic Sections" (76, incl. circles). "Fluids & Thermal Physics" became "Fluid Dynamics" (26) and "Heat & Thermodynamics" (34). "Solid State" was merged into "Electronics & Solid State". New empty topics: "Linear Programming", "Matric Basics".
- **Do not re-run `npm run import:questions` on the original bank:** it would re-create the old topic names. It also no longer resets topic weights unless `--with-weights` is passed.
- **New questions** go in `question_batches/` (see its README), are checked by a script, and are imported through Admin → Import.

## 4. Database design

Create these tables with SQL migrations (in `supabase/migrations/`). Adjust names if needed, but keep the ideas.

- `profiles`: id (= auth user id), full_name, role (`student` | `admin`), created_at
- `exams`: e.g. "NUST NET Engineering", "ECAT"; slug, name, is_active
- `subjects`: name, slug, exam links
- `topics`: subject_id, name, parent_topic_id (for subtopics)
- `questions`: id (keep the original ID like `MATH-TR-1001` as a unique external_id), subject_id, topic_id, subtopic, difficulty, style, question_text, options (jsonb array of 4), has_latex, version, is_active, created_at, updated_at
- `question_keys`: question_id, correct_option, solution. **This table is never readable by students directly.**
- `test_templates`: name, exam_id, type (`full_mock` | `subject` | `topic` | `custom`), duration_minutes, sections (jsonb: subject, number of questions, topic distribution, difficulty mix), marking_scheme (jsonb: marks per correct answer, negative marking per wrong answer, marks for unanswered), is_published, is_free, required_product (nullable, for future payments)
- `attempts`: id, user_id, template_id, started_at, ends_at (set by the server), submitted_at, status (`in_progress` | `submitted` | `expired`), score, max_score, result_summary (jsonb, calculated once at grading)
- `attempt_questions`: attempt_id, question_id, position, shuffled_option_order. The questions for an attempt are fixed when it starts.
- `responses`: attempt_id, question_id, selected_option (nullable), is_marked_for_review, time_spent_seconds, updated_at. Unique on (attempt_id, question_id).
- `user_topic_stats`: user_id, topic_id, subtopic, attempted, correct, total_time_seconds, history (jsonb: accuracy per attempt, for trends), updated_at. Updated when an attempt is graded.
- `settings`: key, value (jsonb). Used for site-wide settings and feature flags (e.g. `leaderboard_enabled`, `payments_enabled`).
- `products`, `entitlements`: product slug, name; user_id, product, valid_from, valid_until. Created now, used later for payments. For now every user can access free tests.
- `admin_audit_log`: admin_id, action, target, details, created_at

Add sensible indexes (e.g. on questions by subject, topic and difficulty; attempts by user; responses by attempt).

**As built (Phase 2)**, see `supabase/migrations/`:
- **Question versions:** each `questions` row is one immutable version. `external_id` is unique per version (`unique (external_id, version)`), and only one row per `external_id` has `is_current = true`. Editing inserts version + 1, so old attempts keep showing exactly what the student saw. `question_keys` belongs to a specific version.
- Options are stored as a 4-item array; `question_keys.correct_option` and `responses.selected_option` are indexes 0–3 into that array (not the shuffled display order). `attempt_questions.option_order` holds the display order.
- `exam_subjects` links subjects to exams (a subject can belong to several exams).
- `topics.default_weight` holds the topic's share of a full mock (from the weightage files); a template section with `topic_distribution: null` uses these.
- `test_templates` also has `slug` and `code` (the short code on the exam screen, e.g. MOCK-01).
- `attempts.template_snapshot` copies the template at start time, so later template edits never change old attempts.
- `settings.is_public` marks settings everyone may read (feature flags); others are admin-only.
- `user_topic_stats` uses `subtopic = ''` for the whole-topic row.
- **Writes:** students cannot write attempts, attempt questions or responses directly; the server (Phase 5) does it after checking ownership, time and input. Students may only update their own `full_name` and `avatar_path`; a trigger blocks role changes. New users always start as `student` (never from sign-up metadata). Admins are promoted by SQL or the service role.
- **Import (Phase 3):** `npm run import:questions` validates the three bank files and prints a report (dry run); `npm run import:questions -- --apply` imports them through the `import_question_batch` database function (service role only, one transaction per batch). Re-running is safe: unchanged questions are skipped (compared by `questions.content_hash`), changed ones become a new version, and questions whose current version has `source = 'admin'` (edited in the admin panel) are never overwritten. Topic weights from the `*_weightage.json` files go into `topics.default_weight` (normalised to 100 per subject). New subjects are added with one line in `scripts/import-questions.ts`. Validation logic lives in `src/features/admin/import/questions.ts` for reuse by the admin bulk import.
- **Tests:** `npm test` runs the migrations in an in-memory Postgres (PGlite) and checks every rule; `npm run test:security` runs the student A/B checks against the real Supabase project.

**As built (Phase 4, authentication):**
- **Page guard:** `src/proxy.ts` (Next 16's name for middleware) sends logged-out visitors on `/dashboard`, `/settings`, `/admin`, `/tests`, `/results`, `/history` and `/progress` to `/login?next=…`, and logged-in users away from `/login`, `/signup` and `/forgot-password`. It also answers a real 404 on `/admin` for anyone who is not an admin. Every page and server action checks the user again on the server (`src/features/auth/session.ts`: `requireUser`, `requireAdmin`); the proxy is only the first gate. The list of protected paths is in `src/features/auth/paths.ts`.
- **Redirects:** `?next=` only ever accepts a path on this site (`safeNextPath`), so login links can't send people elsewhere.
- **Email links** use Supabase's `token_hash` style and go to `/auth/confirm` (works even if the email is opened on another device). Templates to paste into Supabase → Authentication → Emails:
  - Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
  - Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
  - Supabase URL Configuration: Site URL = the site address; Redirect URLs include `<site>/**`.
- **Google:** `/auth/callback` finishes Google sign-in. The button is hidden until `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` in `.env.local` (after Google is set up in Supabase).
- **Settings page:** change name, change password (asks for the current one), delete account (type DELETE; removes the auth user, and the database deletes all their data by cascade).
- Error messages never reveal whether an email is registered. Rate limits: our own (Phase 8) plus Supabase Auth's built-in ones.
- Code that reads cookies runs inside `<Suspense>` and calls `connection()` first (required by `cacheComponents`).
- **Making an admin:** `update profiles set role = 'admin' where id = (select id from auth.users where email = '…');` in the Supabase SQL editor.

**As built (Phase 5, test engine):** see `supabase/migrations/20261213000005_test_engine.sql` and `src/features/tests/`.
- **All fairness rules run in the database.** Students can call only five functions: `start_attempt(template)`, `start_practice(subject, topics, count, difficulty)`, `get_attempt(id)`, `save_responses(id, items)` and `submit_attempt(id)`. Each one checks the login, the verified email and ownership itself. Everything else (`_pick_section_questions`, `_grade_attempt`, …) cannot be called from outside.
- **Access** goes through one function, `can_access_template(user, template)`: published and free today; later it also accepts a valid entitlement (payments).
- **Question selection** (per section):
  1. Each topic gets a share of the questions from its weight (largest-remainder rounding). The weight comes from `topic_distribution` if set, otherwise from `topics.default_weight`. For a chosen topic list, every topic gets an equal share.
  2. Within each topic, questions are spread over easy/medium/hard by the difficulty mix, so small topics still get a hard question now and then.
  3. A topic short of a difficulty is topped up from its other difficulties, then from any allowed topic.
  4. Questions seen in the last `recent_question_window_days` (30) are picked last.
  5. The question order and each question's option order are shuffled and stored.

  On the real bank, a full mock's Mathematics section came out easy 42 / medium 51 / hard 7.
- **Resume:** starting a test you already have open resumes it. At most 10 open tests per student.
- **Topic practice:** 5–50 questions, at 54 seconds per question (the real test's pace), with difficulty mixed/easy/medium/hard. It is stored with no template (`template_id` null, code `PRACTICE`).
- **Answers** are sent as the option's place on screen (0–3) and mapped back to the real option in the database, so the page never learns which original option is which. `get_attempt` never includes answers or solutions.
- **Time:** `ends_at` is set by the database. Saves later than `ends_at` plus `answer_save_grace_seconds` (10) are refused. Overdue attempts are graded as `expired` whenever the student next loads a page. `expire_overdue_attempts()` (service role only) also runs every minute for everyone (pg_cron, Phase 9).
- **Grading** happens once, in `_grade_attempt`. It uses the snapshot's marking scheme (negative marking supported) and stores `result_summary`, which has:
  - totals;
  - a breakdown per section and per topic → subtopic, with time;
  - the five slowest questions;
  - wrong answers given in under 15 seconds.

  It also updates `user_topic_stats` (only answered questions count as attempted; the last 100 history entries are kept).
- **Saving from the browser:** `POST /api/attempts/[id]/responses` and `POST /api/attempts/[id]/submit`. These are route handlers rather than server actions, so a save can finish while the tab is closing. They accept only same-origin JSON requests (CSRF protection).
- **Autosave queue** (`engine/saveQueue.ts`):
  - keeps the latest change per question;
  - sends in batches;
  - keeps unsent changes in `localStorage` (`exam-answers:<attempt id>`);
  - retries with growing pauses, up to 30 seconds.
- **Exam screen** (`components/ExamScreen.tsx`) matches the CBNET layout, plus:
  - section tabs (with answered counts);
  - a "Mark for review" checkbox;
  - a "Clear answer" link;
  - a save indicator.

  The timer is corrected for a wrong device clock. KaTeX is loaded only when a question contains `$…$`. The profile photograph shows "Your Image here" until photo upload exists.
- **Pages:**
  - `/tests`: the list, resume, and the topic practice form;
  - `/tests/[slug]`: instructions, with Start or Resume;
  - `/tests/attempt/[id]`: the exam screen;
  - `/results/[id]`: the result (Phase 6 below).
- **Size:** a full mock's 200 questions are about 13 KB to download (compressed), all in one request.

**As built (Phase 6, results and progress):** see `supabase/migrations/20261213000006_results.sql` and `src/features/results/`.
- **Answers appear only after the test ends.** `get_attempt_review(id)` returns each question with the student's answer, the correct answer (both as places on screen, 0–3), the solution and the time spent. It refuses while the test is still running (`attempt_in_progress`) and refuses other students' attempts.
- **Ranking:** `get_attempt_percentile(id)` compares each student's *first* finished attempt at the same test (ties count half). It returns nothing for topic practice, and it waits until `percentile_min_attempts` students have taken the test; until then the page says how many more are needed.
- **"Practice this topic":** `start_focus_practice(topic, subtopic, count)` makes a 10–20 question practice (the buttons use 15). It picks questions in this order: never seen or last answered wrong, then seen but skipped, then answered correctly.
- **Judging a topic** (`analysis.ts`, unit tested):
  - In one test, a topic or subtopic needs 3 or more questions before it is called weak (below 80%, the lowest three) or strong (60% or more, the highest three). A topic is never both.
  - Over all tests (topic progress page), it needs 5 answered questions: Strong 80%+, Okay 60–79%, Weak below 60%, otherwise "Not enough data".
  - The trend compares the latest answers with the earlier ones; it shows only with enough answers on both sides and a change of 10 points or more.
  - Times are compared with the real test's 54 seconds per question.
- **Pages:**
  - `/results/[id]`: score, ranking, correct/wrong/unanswered, sections, "work on these" (with practice buttons) and strengths, topics that open to subtopics, and time (the five slowest questions and wrong answers given in under 15 seconds, each linking to the review);
  - `/results/[id]/review`: every question with the answers marked by a tick or cross plus words, and the solution. You can filter by section, wrong/unanswered/marked/correct, and topic. The filters live in the address, so a link can point at one question;
  - `/history`: all tests, newest first, 20 per page; unfinished ones show Resume;
  - `/progress`: every topic you have answered, weakest first by default, filter by subject, with a small trend line, subtopics and a practice button;
  - `/dashboard`: score chart (plain SVG, with a table view), recent tests, the three weakest topics with practice buttons.
- Dates are shown in Pakistan time.

**As built (Phase 7, admin panel):** see `supabase/migrations/20261213000007_admin.sql` and `src/features/admin/`.
- **Every admin change goes through an audited database function** (`admin_save_question`, `admin_set_question_active`, `admin_move_questions`, `admin_import_preview`, `admin_import_questions`, `admin_create_topic`, `admin_update_topic`, `admin_merge_topics`, `admin_move_subtopic`, `admin_save_template`, `admin_delete_template`, `admin_set_setting`, `admin_stats`). Each one:
  - checks the admin role itself;
  - writes `admin_audit_log` in the same transaction.

  Admins can no longer write the content tables or the log directly, so no change can skip the log. Reads still use row-level security. Every admin page and server action also calls `requireAdmin()`, and the proxy answers 404 on `/admin/*` for everyone else.
- **Questions** (`/admin/questions`):
  - search by ID or text; filter by subject, topic, subtopic, difficulty and status; 50 per page;
  - tick questions to move them to another topic.

  The editor shows a live preview with maths. Saving an edit makes a new version (old attempts keep the old one); saving with no change makes nothing. New questions get the next free `<CODE>-ADM-0001` ID unless one is typed. Deactivating hides a question from new tests without a new version. The edit page shows versions and how students answered (A–D picks).
- **Bulk import** (`/admin/import`): JSON in the bank's format, or CSV with columns `id, topic, subtopic, difficulty, style, question, option_a…option_d, answer, solution`. The browser reads the file and sends it in batches of 500, which keeps each request small (the maths bank is 1.4 MB). The server validates each batch with the same code as the command-line importer. A dry-run report comes first: new / changed / unchanged / skipped-because-edited-here, new topics, errors and warnings.
- **Topics** (`/admin/topics`):
  - **Rename or change weight:** the tests that name the topic are updated too.
  - **Merge:** moves every version of its questions, students' topic stats (rows of the same attempt are combined), template weights and the topic weight; the merged topic is removed.
  - **Move a whole subtopic** to another topic (with an optional new name): the fix for labels like "geometry scaling". Moves change the current version only, so tests already taken keep their old labels.
- **Tests** (`/admin/templates`):
  - builder for sections (subject, count, all or chosen topics, default/equal or custom topic weights, easy/medium/hard %), time, marking (wrong answers 0 or negative), published, free or paid;
  - paid needs a product, so for now tests stay free until payments exist;
  - deleting keeps students' past results.
- **Settings** (`/admin/settings`): existing keys only, and a value keeps its type. `signups_enabled` = false now closes the sign-up form. To stop every new account, including Google, also turn off sign-ups in Supabase → Authentication.
- **Overview** (`/admin`):
  - users, tests and questions;
  - tests started per day (last 30 days, Pakistan time);
  - hardest questions;
  - **possible wrong answer keys**: 10 or more answers, and under 25% correct or 50% or more picking the same wrong option;
  - the last 20 admin changes.
- **Still by SQL:** making someone an admin (see Phase 4). Adding a new subject: run the importer with one more line in `scripts/import-questions.ts`.

## 5. Security requirements (non-negotiable)

1. **Row Level Security ON for every table**, with explicit policies:
   - Students can read only their own profile, attempts, attempt_questions and responses.
   - Students can never read `question_keys`, and can read `questions` only through the test flow (not the whole bank).
   - Only admins can write questions, templates and settings.
   - Write a test that proves student A cannot read or change student B's data.
2. **The Supabase `service_role` key is used only on the server** and never appears in client code or in the repo. All secrets live in environment variables; commit a `.env.example` with placeholder values only.
3. **Correct answers and solutions are never sent to the browser during a test.** They are only shown on the review page after the attempt is submitted or expired.
4. **The server is the source of truth for time.** `ends_at` is set on the server when an attempt starts. Any answer saved after `ends_at` (plus a small grace period, e.g. 10 seconds) is rejected. A scheduled job (or check on next request) marks overdue attempts as expired and grades them.
5. **Grading happens only on the server** (a Postgres function with `security definer` or a server action using the service role), never in the browser.
6. Validate every input on the server with Zod. Check on every request that the user owns the attempt they are touching.
7. Rate-limit login, sign-up, password reset and answer-saving endpoints.
8. Security headers: Content-Security-Policy, HSTS, X-Frame-Options/frame-ancestors, Referrer-Policy.
9. Sanitize any HTML or rich text. Render LaTeX through KaTeX safely (no raw HTML injection).
10. Email verification required before taking tests. Password reset by expiring email link. Google sign-in as an option.
11. Admin accounts: role checked on the server for every admin route and action; hiding buttons is not enough. Log every admin change in `admin_audit_log`.
12. Students can delete their account and data from their settings page.

**As built (Phase 8, polish and hardening):** see `next.config.ts`, `src/lib/rateLimit.ts`, and migrations `…08_rate_limits.sql`, `…09_hardening.sql`, `…10_settle_overdue.sql`.
- **Security headers on every response:**
  - Content-Security-Policy. Scripts, styles, fonts, images and connections come from this site only, because the browser never talks to Supabase directly. Also `frame-ancestors 'none'`, `object-src 'none'`, and forms only to this site, Supabase and Google.
  - HSTS (2 years), X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy and Cross-Origin-Opener-Policy.
  - Scripts allow `'unsafe-inline'` because Next.js inlines small scripts in every page. Per-request nonces would stop public pages from being cached. Injection is blocked at the source instead: React escapes text and KaTeX runs with `trust: false`.
  - Zod is imported from `@/lib/zod`, which sets `jitless`, so it never tries `eval()`. A lint rule enforces this.
- **Rate limits**, counted in the database so they hold across every server instance:

  | Action | Limits |
  |---|---|
  | Log in | 30 per 5 min per address; 10 per 15 min per email |
  | Sign up, password reset, resend verification | 10 per hour per address; 3 per hour per email |
  | Save answers | 240 per minute per student. The save queue retries on 429, so no answer is lost |
  | Submit | 30 per minute per student |
  | Start a test | 30 per 10 min per student |
  | Change password | 10 per 15 min per student |

  Emails are stored only as hashes. Requests from this computer to localhost skip the per-address limit (development and tests). If the limit check itself fails, the request is allowed. Supabase Auth's own limits apply on top.
- **Overdue tests** ("check on next request"): history, dashboard, progress and the tests list first close and grade the student's own tests whose time ran out (`expire_my_overdue_attempts`). Since Phase 9, a scheduled job also closes them for everyone every minute.
- **Pages:**
  - `error.tsx` ("Something went wrong", try again; technical details stay in the server log);
  - `global-error.tsx`;
  - About, Privacy and Terms (plain drafts: please read them and change anything you disagree with).
- **Accessibility:**
  - primary buttons and the logo use brand-700 for 4.5:1 contrast;
  - warning text is `#b45309`;
  - the exam timer green is `#007a2e`;
  - the logo link has a name.
- **Lighthouse** (mobile: simulated slow phone on Slow 4G, production build) scored 100 for performance, accessibility, best practices and SEO on:
  - home, login, sign-up, about and privacy;
  - dashboard, tests and the exam screen.
- **Tests:** `tests/e2e/main-flow.spec.ts` checks:
  - every public page loads with the security headers and no console errors or policy violations;
  - log in → dashboard → practice test → finish → result → review → history → progress, with no answer key in anything received during the test;
  - student B cannot open, save into, submit or list student A's running test;
  - the per-email login limit.
- **Security review (section 5)**, in the order of the list:
  1. RLS is on for all 17 tables, and visitors and students have no direct write permission on any table. Students also can no longer set `avatar_path` (photos are not built yet). The unused audit-insert policy was dropped.
  2. The service key is in none of the 104 browser files and nowhere in git history. It is used in only two places (account deletion after checking the user, and the rate limiter). `.env.example` has placeholders only.
  3. During a test, answers are absent from every response; three browser tests check this.
  4. Overdue tests are now closed on the next page load.
  6. Every server action and route validates its input with Zod.
  9. KaTeX runs with `trust: false`, and a test proves HTML and `\href` are refused.
  11. Every admin function checks the role and writes the audit log.
  - `npm audit` reports 0 vulnerabilities.
  - **Not fixable in code:** the anon key is public, so Supabase's sign-up and login can be called directly, skipping our forms, our rate limits and `signups_enabled`. Supabase's own limits protect that path. Check these in the Supabase dashboard:
    - minimum password length 8;
    - leaked-password protection;
    - the Auth rate limits;
    - sign-ups switched off there when they must really stop.

**As built (Phase 9, deploy), approved 14 Dec 2026:** the site is live; the account steps are recorded in `docs/launch-checklist.md`. Sentry, Supabase Pro and a custom domain are deferred by choice.
- **Decisions (13 Dec 2026):**
  - launch on the free `.vercel.app` address first and add a domain later;
  - backups: Supabase Pro plus a free nightly copy;
  - code goes to Vercel through a private GitHub repository.
- **Hosting:** `vercel.json` pins the server to Mumbai (`bom1`). Email links use `NEXT_PUBLIC_SITE_URL` if it is set; otherwise they use Vercel's production address, which becomes your domain once one is added.
- **Overdue tests:** a `pg_cron` job (`expire-overdue-attempts`, migration `…11_expire_job.sql`) runs `expire_overdue_attempts()` every minute for everyone.
- **Error tracking:** Sentry (`@sentry/nextjs`), in `src/instrumentation.ts`, `src/instrumentation-client.ts` and the error pages.
  - It is off until `NEXT_PUBLIC_SENTRY_DSN` is set.
  - Browser reports go through our own site (tunnel), so the CSP stays "this site only".
  - Reports carry no user details, cookies, headers, form contents or query strings, and there is no performance tracing.
  - Source maps upload only when `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` are set.
  - Cost: Lighthouse performance went from 100 to 99.
- **Backups:**
  - `.github/workflows/backup.yml` dumps roles, schema and data every night at 02:00 Pakistan time with the Supabase CLI.
  - It fails if the dump lacks `auth.users` or the main tables.
  - Each copy is kept 30 days as a GitHub artifact.
  - It needs the `SUPABASE_DB_URL` secret.
  - Restore steps are in `docs/backup-and-restore.md`.
- **Emails:** Supabase's built-in sender only reaches members of the Supabase team. Until there is a domain, send through a dedicated Gmail account with an app password; after that, use Resend.
- **Live (14 Dec 2026):**
  - The site is at https://prep-time-zeta.vercel.app.
  - The Supabase email templates use `token_hash` links (`/auth/confirm?token_hash=…&type=email|recovery`).
  - Emails were sent through the Gmail account prep.time.pk, with sender name "Preptime"; since 15 Dec 2026 they go through Resend (see "Domain").
  - Sentry is not set up yet.
- **Domain (15 Dec 2026):**
  - `preptime.pk` was registered at PKNIC on 15 Dec 2026 and expires on 15 Dec 2028; renew it in November 2028.
  - PKNIC nameserver set #521529 points the domain to `ns1.vercel-dns.com` and `ns2.vercel-dns.com`, so Vercel handles its DNS.
  - The site's main address is https://www.preptime.pk; `preptime.pk` forwards to it (308).
  - The old address https://prep-time-zeta.vercel.app now forwards to www.preptime.pk (308), and the rest of the link is kept.
  - Supabase Site URL: `https://www.preptime.pk`.
  - Supabase Redirect URLs: the new `https://www.preptime.pk/**` and `https://preptime.pk/**` were added, and the old `.vercel.app` ones were kept so links in emails already sent still work.
  - `NEXT_PUBLIC_SITE_URL` is not set, so email links follow Vercel's production domain.
  - Emails go through Resend's free plan (100 a day, 3,000 a month), from `Preptime <noreply@preptime.pk>`. Tested with a password reset on 15 Dec 2026, which reached the inbox.
  - Resend region: Tokyo. Its DNS records were added to Vercel DNS with "Auto configure", which installed Resend as an app on the Vercel team.
  - Supabase SMTP settings: host `smtp.resend.com`, port 465, username `resend`. The password is a Resend API key with sending access to `preptime.pk` only; it lives only in Supabase.
  - The Gmail account prep.time.pk is no longer used for sending.
  - The nightly backup runs, with the CLI pinned to 3.6.0 because "latest" hit GitHub's rate limit. The first manual run (14 Dec) succeeded.
  - `E2E_BASE_URL=<address> npx playwright test tests/e2e/main-flow.spec.ts` runs the browser test against the live site.

**After Phase 9 (14 Dec 2026), the look and retention work:**
- **Look (22 Dec 2026):** matches the book covers: deep green bands with graph paper and curves (`PageHeader`, `GraphPaper`), white headings, amber for emphasis and the main button on dark areas. This replaces the plain white look and the dashboard preview described below. On phones, logged-in students get a tab bar at the bottom (`TabBar`). The exam screen is unchanged.
- **Name:** the site is called **Preptime** (`src/lib/site.ts`; logo badge "PT"). The home page says "Totally free until August 2027" and no longer shows question or topic counts.
- **Home page:**
  - a faint campus photo behind the top section (`src/assets/campus.webp`, 58 KB);
  - coloured feature icons, a "How it works" strip, and a decorative dashboard preview on desktop.
- **Login and sign-up pages:** the same faint photo behind them.
- **Dashboard daily-habit cards** (`src/features/engagement`):
  - **Today's practice:** 10 questions. The topic is the weakest topic; if none is weak, the biggest topic not yet tried; otherwise the lowest-scoring topic.
  - **Streak:** a day counts at 10 answered questions in finished tests, using Pakistan time. One missed day in any 7 days becomes a rest day; two misses in a row end the streak.
  - **NET countdown:** the student's date is stored in their auth `user_metadata.net_date`, so it needed no database change.
- **Header:** the name shows on phones too, with compact `nav` buttons that fit at 360 px.
- **Try 10 questions** (`/try`, public, `src/features/sample`, 20 Dec 2026): ten fixed questions (5 Maths, 3 Physics, 2 English) without an account, then the score and solutions.
  - It is the main button on the home page; sign-up is the second.
  - It uses the mock tests' exam screen (CBNET layout) in a guest mode: three sections, and a 9-minute timer, which is the real NET's pace of 54 seconds a question.
  - The questions are a copy kept in `questions.ts` (server only), so the page is static and uses no database. The answers reach the browser only after the visitor finishes.
  - Nothing is saved.
- **Books** (`/books`, public, 20 Dec 2026): replaces the old study guide page; `/study-guide` and the old PDF link redirect here.
  - Two free PDFs in `public/downloads`: the question book (which includes the study guide) and the book of worked solutions. Details and covers are in `src/lib/books.ts`.
  - **Download counts** (27 Dec 2026, migration `…14_book_downloads.sql`): clicks on Download or Open, one number per book per day (Pakistan time), shown on the admin overview. Nothing about the visitor is stored. Automated browsers (`navigator.webdriver`) are left out here and in Vercel Analytics.
  - Advertised on the home page under the top section; linked from the header, footer and dashboard.
- **NUST aggregate calculator** (`/aggregate-calculator`, public, `src/features/aggregate`):
  - formula: NET 75% + HSSC 15% + SSC 10% (weights in `calc.ts`);
  - shows the NET score needed for a target aggregate, and warns below the 60% SSC/HSSC minimum;
  - works entirely in the browser; nothing is sent or saved;
  - linked from the header (tablet and up), footer, home page and dashboard.

## 6. The test engine

**Starting a test**
- The server picks questions according to the template (subject counts, topic distribution from weightage, difficulty mix), avoiding questions the student has seen recently where possible.
- Question order and option order are shuffled per attempt, and stored in `attempt_questions` so a refresh shows the same test.
- Return all questions for the attempt in one request (without answers), so moving between questions is instant.

**During the test**
- A visible countdown timer, calculated from the server's `ends_at` (correct for the device clock being wrong).
- A question palette showing answered, unanswered, marked-for-review and current question.
- Section tabs for full mocks (Math, Physics, English, etc.).
- "Mark for review" and "clear answer".
- **Autosave**: each answer change updates the screen instantly and is saved in the background. If saving fails (bad internet), keep it in a local queue and retry, and show a small "saved / saving / offline" indicator.
- If the student closes the tab or loses connection, they can resume where they left off until `ends_at`.
- Warn before submitting if questions are unanswered. Auto-submit when time runs out.
- Track time spent per question.

**Exam screen layout: match the real computer-based NUST test (CBNET)**

The test-taking screen for full mocks must closely copy the layout and controls of the official CBNET sample, so students practise on a familiar interface. A reference screenshot is in `docs/cbnet-reference.png`; match it closely in structure, proportions, colors and behavior. Topic practice tests use the same screen.

Do NOT copy NUST's name, logo, crest or test codes as if this were the official site. The header shows our own test name. Put a small line under the test area: "Practice simulation, not affiliated with NUST."

Layout, top to bottom, inside a thin blue double border on a white page:

1. **Header strip** (white, one line):
   - Left: current section/subject name in green (e.g. "Mathematics").
   - Center: test name in bold red (e.g. "NET Engineering Full Mock").
   - Right: our own short test code in red (e.g. "MOCK-05").
2. **Main area**: two columns.
   - **Left (wide) question panel**:
     - Light blue bar: "Question No : **1 of 25**" on the left (numbering is per section, number in blue) and "Marks: **1**" on the right, with a small blue icon button that expands/collapses the question box.
     - Label "Question" (serif font), then a bordered white box with the question text in a monospace font. Long text scrolls inside the box. Math still renders with KaTeX; images appear inside the box.
   - **Right (narrow) panel**: titled "Photograph", a box with a thin red border showing the student's profile picture, or a placeholder reading "Your Image here".
3. **Answer bar** (light blue, full width): "**Answer** (Please select your correct option)", with the bracketed part in blue.
4. **Four options**, each one row: a radio button on the left, then a bordered white box (monospace text) holding the option. Clicking the radio button or anywhere on the box selects it. No A/B/C/D letters shown, matching the reference.
5. **Bottom bar**:
   - Left: a timer block. Top line "Start Time: 10:37 AM" (time in blue). Below it, a solid green box with a large white number of minutes and "min", "Remaining" underneath, and an analog clock icon beside it. In the last 5 minutes the green box turns red. It shows minutes only, like the original, but the tooltip shows minutes and seconds.
   - Right: a row of square icon buttons with labels, in this order: **Save, Next, Prev, Review, Next Section, Prev Section, First, Last, Help**. Blue buttons when active, grey when disabled (e.g. Prev on the first question).
   - Center, below: link "Click here to **FINISH** Your Test" (FINISH in bold, larger).

Behavior:
- **Save** saves the selected answer for the current question and moves to the next one. Answers are ALSO autosaved in the background as soon as an option is clicked (section 6 autosave rules still apply); show a small "Saved" note after saving.
- **Next / Prev / First / Last** move within the current section. **Next Section / Prev Section** jump between subjects.
- **Review** opens a screen listing every question of every section as numbered boxes colored by status (answered, not answered, not visited, marked for review), with a legend; clicking a box opens that question. Add a "Mark for review" checkbox near the Marks label.
- **Help** opens a short instructions panel explaining each button.
- **FINISH** shows a confirmation with counts of answered and unanswered questions per section before submitting.
- Keyboard shortcuts on desktop: 1–4 select an option, Right/Left arrows for Next/Prev.

Mobile (screens narrower than 768px): keep the same look, colors and labels, but stack it: header, question, options, then the timer pinned at the top, and the buttons in a fixed bottom bar showing Prev, Save & Next, Review and a "More" menu for the rest. Hide the photograph panel on mobile.

**Grading and results** (calculated once on submit, stored in `result_summary`)
- Total score using the template's marking scheme (including negative marking if set)
- Correct / wrong / unanswered counts
- Section-wise and topic-wise accuracy, expandable to **subtopic level** (e.g. Trigonometry → "Arc length and sector area": 1/3 correct). Show correct / wrong / unanswered counts and average time for each topic and subtopic.
- Weakest and strongest topics and subtopics (ignore any with fewer than 3 questions in that attempt, so one question doesn't decide "weak")
- Time analysis: average time per question, slowest questions, questions answered too fast and wrong
- Percentile compared with other students who took the same template (once there are enough attempts)

**Review page**
- Every question with the student's answer, the correct answer and the solution, with filters: all, wrong, unanswered, marked, by topic.

## 7. Pages

Public:
- Home page: what the site offers, call to sign up
- Login, sign up, forgot password, verify email
- About, Privacy Policy, Terms

Student (logged in):
- Dashboard: recent attempts, progress chart, weak topics, a "start a test" call to action
- Test list: full mocks, subject tests, topic practice (choose subject, topics, number of questions, difficulty)
- Test-taking screen (section 6)
- Result page and review page
- History: all past attempts
- **Topic progress page**: one page listing every subject → topic → subtopic, built from ALL of the student's attempts (mocks and practice). For each topic and subtopic show:
  - accuracy (%) and number of questions attempted
  - a trend: improving, steady or getting worse, comparing the most recent attempts with earlier ones, plus a small sparkline of accuracy over time
  - average time per question compared with the time the real test allows (180 min / 200 questions = 54 seconds)
  - a status label: Strong (80%+), Okay (60–79%), Weak (below 60%), Not enough data (fewer than 5 questions)
  - a "Practice this topic" button that starts a 10–20 question practice test on that topic, favoring questions the student has not seen or got wrong before
  - sorting (weakest first by default) and filtering by subject
  - Keep this page fast: maintain a `user_topic_stats` table (user, topic, subtopic, attempted, correct, total time, last updated) that is updated once when an attempt is graded, instead of recalculating from every response on each page view. Students can read only their own rows (RLS).
- Settings: name, password, delete account

Admin:
- Question list with search and filters (subject, topic, difficulty, ID, text)
- Add / edit / deactivate questions with live LaTeX preview; editing creates a new version so old attempts are unchanged
- Bulk import from JSON and CSV (same format as section 3), with a dry-run report before saving
- Topic management (rename, merge, move questions between topics)
- Test template builder (sections, counts, topic distribution, difficulty mix, timing, marking scheme, free or paid)
- Settings and feature flags
- Basic stats: users, attempts per day, hardest questions (lowest accuracy), questions with suspicious stats (e.g. almost everyone gets it wrong, which may mean a wrong answer key)

## 8. Speed requirements

- Mobile-first layout. Target Lighthouse performance score of 90+ on mobile.
- Supabase and any server functions in the Mumbai region (or nearest).
- Static or cached rendering for public pages.
- Load all of an attempt's questions in one request; save answers in the background.
- Load KaTeX only where math is shown.
- Compress images (WebP, Next.js `<Image>`).
- Results are calculated once at submission and stored, not recalculated on every view.
- Test on throttled "Slow 4G" in Chrome DevTools before marking a phase done.

## 9. Customization requirements

- Test formats, timings, marking schemes, topic weightage and feature flags live in the database and are editable from the admin panel. Nothing about the NUST format is hard-coded.
- **Default full-mock format (NET-Engineering, current pattern):** create this as the seeded "NET Engineering Full Mock" template, editable from the admin panel:

  | Section (in this order) | MCQs | Weightage |
  |---|---|---|
  | Mathematics | 100 | 50% |
  | Physics | 60 | 30% |
  | English | 40 | 20% |
  | **Total** | **200** | 100% |

  - Duration: 180 minutes for the whole test (one shared timer, students may move freely between sections)
  - Marking: +1 per correct answer, 0 for wrong, 0 for unanswered (no negative marking). Show the score out of 200 and as a percentage.
  - The 50/30/20 weightage is from NUST's official "Subjects Included in NET with Weightings" page. The MCQ count, duration and no-negative-marking come from prep sources, not the official page, so keep all of them editable.
  - This stream no longer has Chemistry, Computer Science or Intelligence sections. The CBNET reference screenshot shows an older Chemistry section; copy its layout, not its subjects.
  - Also seed shorter templates: a "Half Mock" (50 / 30 / 20 MCQs, 90 minutes) and per-subject tests (e.g. Mathematics 100 MCQs in 90 minutes, Physics 60 in 54 minutes, English 40 in 36 minutes).
- All styling comes from one theme config; build reusable components (Button, Card, QuestionView, Timer, Palette, ProgressChart).
- Organize code by feature: `features/auth`, `features/tests`, `features/results`, `features/admin`, and later `features/payments`. Keep business logic (selection, grading, analytics) in plain TypeScript or SQL functions separate from UI, with unit tests.
- Question text, options and solutions must support a future Urdu version (store text so a `language` field can be added without restructuring).

## 10. Future payments (do not build now)

- Access to a test is checked through one function, e.g. `canAccessTemplate(user, template)`, which today returns true for free tests. Later it will check `entitlements`.
- Later, payment gateway webhooks (e.g. JazzCash, Easypaisa, Safepay or another provider) will create `entitlements` rows. Access will never be granted from a browser redirect alone.

## 11. Build phases

Do ONE phase at a time. At the end of each phase: run the tests, run the app, tell me exactly how to check it myself, update this file if anything changed, commit, and **stop and wait for my approval** before the next phase.

1. **Setup**: Next.js + TypeScript + Tailwind + Supabase project wiring, theme config, folder structure, `.env.example`, Git, basic layout and home page.
2. **Database + security**: all migrations, RLS policies, the security test from section 5.
3. **Import**: a script (`scripts/import-questions.ts`) that imports the three JSON banks into `questions` and `question_keys`, maps topics, sets `has_latex`, is safe to re-run (upsert by external ID), and prints a report (counts per subject, topic and difficulty, any problems).
4. **Auth**: sign up, email verification, login, Google sign-in, password reset, logout, profile, delete account, route protection, admin role.
5. **Test engine**: templates, start attempt, test screen, autosave with offline queue, timer, palette, submit, auto-expire, server-side grading.
6. **Results**: result page (with topic and subtopic breakdown), review page, history, topic progress page with "Practice this topic", dashboard with progress chart and weak topics.
7. **Admin panel**: everything in section 7 (Admin).
8. **Polish and hardening**: mobile UI review, loading and error states, empty states, Lighthouse 90+, security headers, rate limits, Playwright tests for the main flows (sign up → take test → submit → see results; student A cannot see student B's data; answers are not in the network responses during a test).
9. **Deploy**: Vercel + Supabase production setup, custom domain, backups, error tracking (Sentry), launch checklist.

## 12. How to work with me

- I am not an experienced developer. Explain what you are doing in plain language, briefly, and tell me exactly what I need to do myself (e.g. create a Supabase project, paste a key into `.env.local`).
- Never ask me to paste secret keys or passwords into the chat; tell me which file to put them in.
- Prefer simple, readable code over clever code.
- If something in this file is unclear or seems wrong, ask before building.
- Before finishing phase 8, do a full security review of the project against section 5 and report what you found and fixed.
