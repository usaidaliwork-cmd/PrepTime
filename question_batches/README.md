# New question batches

New questions written for Preptime, kept apart from the original bank in
`data/NUST_Question_Bank/` (which stays read-only).

## How a batch is made and imported

1. Write `question_batches/<subject>/<PREFIX>-batch-NN.json`, in the same format as the
   original bank: a JSON array of `{ id, topic, subtopic, difficulty, style, question,
   options[4], answer, solution }`. Ids use the 2000+ range (e.g. `MATH-CS-2001`).
   Topic names must match the live topics exactly.
2. Write `<PREFIX>-batch-NN.checks.mjs` next to it: one check per question that
   recomputes the answer and returns the exact text of the correct option.
3. `npm run check:batch -- <file> --shuffle`: runs the Admin -> Import validation,
   checks every formula renders with KaTeX, recomputes every answer, rejects one-line
   solutions, then spreads the correct answers over A-D.
4. `npm run import:batch -- <file>` (dry run: also refuses unknown topic names and
   question text already in the bank), then add `--apply`.

All questions are written from scratch. Nothing is copied or reworded from books
(OETP, Dogar, KIPS, Mathsflix or others). Plan and targets:
`reports/NET Maths and Physics analysis.md` and PROJECT.md section 3.

## Imported so far

| Date | File | Topic | Qs | Easy / Medium / Hard |
|---|---|---|---|---|
| 16 Dec 2026 | maths/MATH-CS-batch-01.json | Conic Sections | 12 | 0 / 3 / 9 |
| 16 Dec 2026 | maths/MATH-CS-batch-02.json | Conic Sections | 30 | 6 / 14 / 10 |
| 16 Dec 2026 | physics/PHY-HT-batch-01.json | Heat & Thermodynamics | 30 | 8 / 12 / 10 |
| 16 Dec 2026 | physics/PHY-CR-batch-01.json | Circular & Rotational Motion | 30 | 6 / 11 / 13 |
| 16 Dec 2026 | maths/MATH-LP-batch-01.json | Linear Programming | 30 | 9 / 11 / 10 |
| 16 Dec 2026 | maths/MATH-MB-batch-01.json | Matric Basics | 30 | 10 / 14 / 6 |
| 16 Dec 2026 | maths/MATH-IC-batch-01.json | Integral Calculus | 30 | 3 / 15 / 12 |
| 16 Dec 2026 | maths/MATH-PR-batch-01.json | Permutations, Combinations & Probability | 30 | 4 / 15 / 11 |
| 16 Dec 2026 | maths/MATH-VC-batch-01.json | Vectors | 30 | 6 / 12 / 12 |
| 16 Dec 2026 | maths/MATH-CS-batch-03.json | Conic Sections | 30 | 6 / 10 / 14 |

Total new: 282 (Maths 222, Physics 60; 107 hard).

## Still to do (targets from the report)

| Topic | Now | Target | Still needed |
|---|---|---|---|
| Conic Sections | 148 | ~270 | ~120 |
| Matric Basics | 30 | 120 | 90 |
| Linear Programming | 30 | 90 | 60 |
| Integral Calculus | 210 | 240 | 30 |
| Permutations, Combinations & Probability | 120 | 150 | 30 |
| Vectors (Maths) | 120 | 150 | 30 |
| Heat & Thermodynamics | 64 | 120 | 56 |
| Circular & Rotational Motion | 60 | 90 | 30 |
| Kinematics / Dynamics / Electrostatics | 90 / 90 / 120 | +30 each | 90 |

Hard questions: Maths 235 of 3,222 (7%), Physics 114 of 1,860 (6%); target 20%.
Topics still with no hard questions: Differential Calculus, Induction & Binomial,
Sequences & Series, Logic, Fluid Dynamics.
Then: step-by-step rewrites of the ~1,400 one-line solutions.
