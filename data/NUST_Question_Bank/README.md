# NUST Entry Test (Engineering) - Question Bank

| Subject | Questions | Bank file |
|---|---|---|
| Mathematics | 3,000 | mathematics/math_bank_3000.json |
| Physics | 1,800 | physics/physics_bank_1800.json |
| English | 1,200 | english/english_bank_1200.json |
| Total | 6,000 | |

Each subject folder holds the full bank, per-topic files (`topics/`), a weightage report (`*_weightage.json`) and, for Mathematics and Physics, the transcribed sample questions (`samples/`).

## Question format
`id, topic, subtopic, difficulty, (style), question, options[4], answer ("A"-"D"), solution`

- Mathematics uses `$...$` LaTeX in text (render with MathJax or KaTeX). Physics and English are plain text.
- Physics states g = 9.8 m/s² in every question that uses it.

## Website
`website/index.html` is a single self-contained page with a subject switcher, practice mode, timed mock mode, question palette and result breakdown. Open it in a browser (MathJax loads from the internet for Mathematics).

Still to come: Chemistry, IQ, ECAT.
