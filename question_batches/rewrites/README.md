# Solution rewrites

Turning one-line solutions in the live bank into short step-by-step working. Answers never
change: only the solution text of a question is replaced, as a new version with the same id.

1. `node --env-file-if-exists=.env.local question_batches/rewrites/export.mjs`
   exports live medium/hard questions whose solution is under 80 characters into
   `<SUBJECT>-<difficulty>-NN.source.json` (25 each). It never overwrites an existing file.
   Our own new batches (ids 2xxx) are skipped: they already show working.
2. `node question_batches/rewrites/gen.mjs question_batches/rewrites/MATH-medium-07`
   writes `MATH-medium-07.solutions.json` from
   - `templates.mjs` / `templates-medium.mjs`: for question families generated from one
     pattern. The working is rebuilt from the question's own numbers, and the computed answer
     must equal the marked option (and no other option), or gen stops. This also finds a
     wrong answer key, if there is one: none so far.
   - `MATH-medium-07.hand.json` (optional): `{ "ID": "solution" }` written by hand.
   It lists the questions that still need a hand-written solution.
3. `node question_batches/rewrites/apply.mjs question_batches/rewrites/MATH-medium-07 [--partial]`
   checks every new solution (longer than the old, at least two lines, KaTeX renders, nothing
   else changed) and writes `MATH-medium-07.json`. `--partial` takes only the questions that
   have a new solution so far.
4. `npm run import:batch -- question_batches/rewrites/MATH-medium-07.json --apply`

Physics hard chunks (`PHY-hard-01..04`) were written fully by hand in `.solutions.json`.
Numbers stay easy by hand; where a question states g = 9.8 or π = 3.14, the working uses it.
