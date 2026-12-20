# Sample

The public "Try 10 NET questions" page (`/try`): no account, nothing saved, no database.

- `questions.ts`: the ten questions and their answers (server only). Edit this file to change them.
- `actions.ts`: sends the answer key back after the answers are handed in.
- `score.ts`: the score, per subject.
- `attempt.ts` and `SampleTest.tsx`: show the questions on the mock tests' own exam screen (`ExamScreen` in guest mode), then the result.
