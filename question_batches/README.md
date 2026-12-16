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

Rebuilt by `node question_batches/progress.mjs`.

| File | Topic | Qs | Easy / Medium / Hard |
|---|---|---|---|
| maths/MATH-CS-batch-01.json | Conic Sections | 12 | 0 / 3 / 9 |
| maths/MATH-CS-batch-02.json | Conic Sections | 30 | 6 / 14 / 10 |
| maths/MATH-LP-batch-01.json | Linear Programming | 30 | 9 / 11 / 10 |
| maths/MATH-MB-batch-01.json | Matric Basics | 30 | 10 / 14 / 6 |
| maths/MATH-IC-batch-01.json | Integral Calculus | 30 | 3 / 15 / 12 |
| maths/MATH-PR-batch-01.json | Permutations, Combinations & Probability | 30 | 4 / 15 / 11 |
| maths/MATH-VC-batch-01.json | Vectors | 30 | 6 / 12 / 12 |
| maths/MATH-CS-batch-03.json | Conic Sections | 30 | 6 / 10 / 14 |
| maths/MATH-DC-batch-01.json | Differential Calculus | 30 | 0 / 12 / 18 |
| maths/MATH-BT-batch-01.json | Mathematical Induction & Binomial Theorem | 28 | 3 / 10 / 15 |
| maths/MATH-SS-batch-01.json | Sequences & Series | 28 | 4 / 12 / 12 |
| maths/MATH-OL-batch-01.json | Other (Logic) | 20 | 0 / 3 / 17 |
| maths/MATH-MB-batch-02.json | Matric Basics | 30 | 5 / 17 / 8 |
| maths/MATH-LP-batch-02.json | Linear Programming | 30 | 4 / 13 / 13 |
| maths/MATH-CS-batch-04.json | Conic Sections | 30 | 6 / 11 / 13 |
| maths/MATH-IC-batch-02.json | Integral Calculus | 30 | 6 / 12 / 12 |
| maths/MATH-PR-batch-02.json | Permutations, Combinations & Probability | 30 | 3 / 14 / 13 |
| maths/MATH-VC-batch-02.json | Vectors | 30 | 4 / 12 / 14 |
| maths/MATH-MB-batch-03.json | Matric Basics | 30 | 8 / 13 / 9 |
| maths/MATH-LP-batch-03.json | Linear Programming | 30 | 5 / 10 / 15 |
| maths/MATH-CS-batch-05.json | Conic Sections | 30 | 5 / 13 / 12 |
| maths/MATH-CS-batch-06.json | Conic Sections | 30 | 4 / 11 / 15 |
| maths/MATH-MB-batch-04.json | Matric Basics | 30 | 6 / 11 / 13 |
| maths/MATH-CS-batch-07.json | Conic Sections | 30 | 4 / 10 / 16 |
| physics/PHY-HT-batch-01.json | Heat & Thermodynamics | 30 | 8 / 12 / 10 |
| physics/PHY-CR-batch-01.json | Circular & Rotational Motion | 30 | 6 / 11 / 13 |
| physics/PHY-HT-batch-02.json | Heat & Thermodynamics | 30 | 6 / 14 / 10 |
| physics/PHY-KN-batch-01.json | Kinematics | 30 | 4 / 14 / 12 |
| physics/PHY-DY-batch-01.json | Dynamics & Momentum | 30 | 4 / 11 / 15 |
| physics/PHY-ES-batch-01.json | Electrostatics | 30 | 5 / 13 / 12 |
| physics/PHY-CR-batch-02.json | Circular & Rotational Motion | 30 | 5 / 11 / 14 |
| physics/PHY-FD-batch-01.json | Fluid Dynamics | 20 | 2 / 10 / 8 |
| physics/PHY-EC-batch-01.json | Electronics & Solid State | 20 | 0 / 4 / 16 |
| physics/PHY-OE-batch-01.json | Optics & EM Waves | 20 | 0 / 5 / 15 |
| physics/PHY-WE-batch-01.json | Work, Energy & Power | 20 | 0 / 5 / 15 |
| physics/PHY-VM-batch-01.json | Vectors & Measurements | 20 | 0 / 6 / 14 |
| physics/PHY-AC-batch-01.json | Alternating Current | 20 | 0 / 6 / 14 |
| physics/PHY-ME-batch-01.json | Magnetism & EM Induction | 20 | 0 / 4 / 16 |
| physics/PHY-HT-batch-03.json | Heat & Thermodynamics | 26 | 4 / 7 / 15 |

Total new: 1064 (Maths 688, Physics 376; 498 hard).

## Still to do (targets from the report)

Live counts on 16 Dec 2026. Every topic target from the report is now met:

| Topic | Now | Target |
|---|---|---|
| Conic Sections | 268 | ~270 |
| Matric Basics | 120 | 120 |
| Linear Programming | 90 | 90 |
| Integral Calculus | 240 | 240 |
| Permutations, Combinations & Probability | 150 | 150 |
| Vectors (Maths) | 150 | 150 |
| Heat & Thermodynamics | 120 | 120 |

Hard questions: Maths 450 of 3,686 active (12%, target ~450). Physics 290 of 2,176 (13%, target ~270).

### Step-by-step solutions (see `rewrites/README.md`)

- Hard, one-line solutions: all rewritten (Physics 90, Maths 125).
- Medium Maths: all rewritten (`rewrites/templates*.mjs` for the common patterns,
  `rewrites/hand/math-*.json` for the rest). MATH-OL-1052 and MATH-OL-1057 (the Sara/Omar and
  Sara/Hina truth-teller puzzles) were deactivated on 16 Dec 2026 instead: each is a liar
  paradox with no consistent answer. They stay in the database (old results keep working)
  and can be switched back on from the admin page if they are ever reworded.
- Medium Physics: all 644 rewritten by hand (`rewrites/hand/phy-NN.json`).
- Easy: not planned (most easy questions are one-step recall).
