import "server-only";
import type { QuizKey, QuizQuestion } from "./types";

/**
 * The five quick-quiz questions on the home page, with their answers. Copied from the
 * question bank (the ids are the bank ids) so the home page stays static. "server-only"
 * keeps the answers out of the page: each one is sent only after the visitor picks an option.
 * A correction made in the admin panel must be made here too.
 */
const QUIZ: (QuizQuestion & QuizKey)[] = [
  {
    "id": "MATH-IC-1069",
    "subject": "Mathematics",
    "topic": "Integral Calculus",
    "text": "Evaluate $\\displaystyle\\int e^{5x}\\,dx$.",
    "options": [
      "$e^{5x}+C$",
      "$\\dfrac{1}{5}e^{5x}+C$",
      "$\\dfrac{1}{5}e^{x}+C$",
      "$5e^{5x}+C$"
    ],
    "latex": true,
    "correct": 1,
    "solution": "Use the standard integral with the chain-rule factor $\\dfrac1{5}$: $\\dfrac{1}{5}e^{5x}+C$."
  },
  {
    "id": "PHY-WE-2013",
    "subject": "Physics",
    "topic": "Work, Energy & Power",
    "text": "A 2 kg mass is carried 5 m horizontally at a constant height. How much work does gravity do on it?",
    "options": [
      "100 J",
      "0 J",
      "10 J",
      "−100 J"
    ],
    "latex": false,
    "correct": 1,
    "solution": "Gravity acts vertically and the displacement is horizontal, so the angle is 90° and W = Fd cos 90° = 0."
  },
  {
    "id": "ENG-AL-1050",
    "subject": "English",
    "topic": "Analogies",
    "text": "Jeans : Denim ::",
    "options": [
      "Butter : Cream",
      "Horse : Foal",
      "Angry : Furious",
      "Finger : Hand"
    ],
    "latex": false,
    "correct": 0,
    "solution": "The relationship is object : material it is made from: Jeans is to Denim as Butter is to Cream."
  },
  {
    "id": "PHY-ES-2019",
    "subject": "Physics",
    "topic": "Electrostatics",
    "text": "Capacitors of 6 μF and 3 μF are joined in parallel. What is their combined capacitance?",
    "options": [
      "2 μF",
      "18 μF",
      "3 μF",
      "9 μF"
    ],
    "latex": false,
    "correct": 3,
    "solution": "In parallel the capacitances simply add: C = 6 + 3 = 9 μF.\n(Capacitors combine the opposite way to resistors.)"
  },
  {
    "id": "MATH-IC-2010",
    "subject": "Mathematics",
    "topic": "Integral Calculus",
    "text": "Evaluate $\\displaystyle\\int \\dfrac{2x+1}{x^2+x+5}\\,dx$.",
    "options": [
      "$\\ln|x^2+x+5|+C$",
      "$\\dfrac{1}{x^2+x+5}+C$",
      "$(2x+1)\\ln|x^2+x+5|+C$",
      "$\\tan^{-1}(x^2+x+5)+C$"
    ],
    "latex": true,
    "correct": 0,
    "solution": "The numerator is the derivative of the denominator: $\\dfrac{d}{dx}(x^2+x+5)=2x+1$.\n$\\displaystyle\\int\\dfrac{f'(x)}{f(x)}dx=\\ln|f(x)|+C$, so the answer is $\\ln|x^2+x+5|+C$."
  }
];

/** What the page gets: no answers, no solutions. */
export const quizQuestions: QuizQuestion[] = QUIZ.map(({ id, subject, topic, text, options, latex }) => ({ id, subject, topic, text, options, latex }));

export const quizKeys: QuizKey[] = QUIZ.map(({ correct, solution }) => ({ correct, solution }));
