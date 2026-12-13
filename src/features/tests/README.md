# Tests

Test templates, question selection, attempts, the exam screen, autosave, timer and grading (built in Phase 5).

- **Database:** `supabase/migrations/20261213000005_test_engine.sql`. It handles question selection, time limits, saving and grading; the rules live there so the browser cannot bend them.
- `engine/`: plain TypeScript with unit tests (`engine.test.ts`):
  - `timer.ts`: the countdown, corrected for a wrong device clock;
  - `navigation.ts`: Next, Prev, First, Last, sections and palette status;
  - `saveQueue.ts`: background saving with an offline queue and retries.
- `components/ExamScreen.tsx`: the CBNET-style test screen. `StartForms.tsx` holds the Start, Resume and topic practice forms.
- `queries.ts` (reads), `actions.ts` (starting tests), `schemas.ts` (input checks) and `errors.ts` (friendly messages).
- **API routes** used by the exam screen: `src/app/api/attempts/[id]/responses` and `src/app/api/attempts/[id]/submit`.
- **Tests:**
  - `tests/db/engine.test.ts`: the database rules, run in memory;
  - `tests/security/engine.supabase.test.ts`: the live project with the real bank;
  - `tests/e2e/exam.spec.ts`: a real browser on phone and desktop.
