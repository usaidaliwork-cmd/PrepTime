import "server-only";
import type { SampleKey, SampleQuestion } from "./types";

/**
 * The ten questions on /try, with their answers. "server-only" makes the build
 * fail if a browser component imports this file, so the answers cannot end up in
 * the page. Copied from the question bank (the ids are the bank ids) so the page
 * is static and needs no database; a correction made in the admin panel must be
 * made here too. Keep them grouped by subject: the subjects become the sections.
 */
const SAMPLE: (SampleQuestion & SampleKey)[] = [
  {
    id: "MATH-QE-1025",
    subject: "Mathematics",
    topic: "Quadratic Equations",
    text: "If $\\alpha,\\beta$ are the roots of $3x^{2}-x+2=0$, find the sum of the roots.",
    options: [
      "$\\dfrac{1}{3}$",
      "$\\dfrac{4}{3}$",
      "$\\dfrac{13}{9}$",
      "$-\\dfrac{1}{3}$"
    ],
    latex: true,
    correct: 0,
    solution: "Sum $=-\\dfrac ba=\\dfrac{1}{3}$."
  },
  {
    id: "MATH-DC-1021",
    subject: "Mathematics",
    topic: "Differential Calculus",
    text: "Find $\\dfrac{d}{dx}\\left(e^{2x}\\right)$.",
    options: [
      "$e^{2x}$",
      "$-2e^{2x}$",
      "$3e^{2x}$",
      "$2e^{2x}$"
    ],
    latex: true,
    correct: 3,
    solution: "$\\dfrac{d}{dx}e^{u}=e^{u}\\dfrac{du}{dx}$. Here $u=2x$, so $\\dfrac{du}{dx}=2$.\nThe derivative is $2e^{2x}$."
  },
  {
    id: "MATH-MD-1005",
    subject: "Mathematics",
    topic: "Matrices & Determinants",
    text: "If $A$ is invertible with $|A|=4$, find $|A^{-1}|$.",
    options: [
      "$\\dfrac{1}{4}$",
      "$-\\dfrac{3}{4}$",
      "$\\dfrac{13}{4}$",
      "$\\dfrac{1}{2}$"
    ],
    latex: true,
    correct: 0,
    solution: "$AA^{-1}=I$, so $|A|\\,|A^{-1}|=|I|=1$.\n$|A^{-1}|=\\dfrac{1}{|A|}=\\dfrac{1}{4}$."
  },
  {
    id: "MATH-PR-1056",
    subject: "Mathematics",
    topic: "Permutations, Combinations & Probability",
    text: "There are 7 people at a party and each shakes hands with every other person once. How many handshakes occur?",
    options: [
      "$63$",
      "$42$",
      "$21$",
      "$20$"
    ],
    latex: true,
    correct: 2,
    solution: "Each handshake is a choice of 2 people out of 7, order not mattering.\n$\\binom{7}{2}=\\dfrac{7\\times6}{2}=21$."
  },
  {
    id: "MATH-BT-1068",
    subject: "Mathematics",
    topic: "Mathematical Induction & Binomial Theorem",
    text: "Find the term independent of $x$ in the expansion of $\\left(x+\\dfrac1x\\right)^{12}$.",
    options: [
      "$926$",
      "$2772$",
      "$\\dfrac{1}{924}$",
      "$924$"
    ],
    latex: true,
    correct: 3,
    solution: "The general term $\\binom{12}{r}x^{12-2r}$ is constant when $r=6$: $\\binom{12}{6}=924$."
  },
  {
    id: "PHY-ES-1097",
    subject: "Physics",
    topic: "Electrostatics",
    text: "Two charges repel each other with a force F. If the distance between them is tripled, the force becomes",
    options: [
      "F/9",
      "3F",
      "9F",
      "F/3"
    ],
    latex: false,
    correct: 0,
    solution: "Coulomb's law: F ∝ 1/r², so the force depends on the inverse square of the distance.\nTripling r multiplies F by 1/3² = 1/9: the new force is F/9."
  },
  {
    id: "PHY-KN-2014",
    subject: "Physics",
    topic: "Kinematics",
    text: "A ball rolls off a 45 m high cliff horizontally at 10 m/s. How far from the foot of the cliff does it land? (g = 10 m/s²)",
    options: [
      "30 m",
      "45 m",
      "15 m",
      "90 m"
    ],
    latex: false,
    correct: 0,
    solution: "Vertical motion starts from rest: 45 = ½ × 10 × t², so t = 3 s.\nHorizontal speed stays 10 m/s: distance = 10 × 3 = 30 m."
  },
  {
    id: "PHY-DY-2021",
    subject: "Physics",
    topic: "Dynamics & Momentum",
    text: "A 2 kg body has 100 J of kinetic energy. What is its momentum?",
    options: [
      "10 kg m/s",
      "20 kg m/s",
      "200 kg m/s",
      "40 kg m/s"
    ],
    latex: false,
    correct: 1,
    solution: "KE = p²/(2m), so p = √(2m × KE).\np = √(2 × 2 × 100) = √400 = 20 kg m/s. (Check: v = 10 m/s, so p = 2 × 10 ✓.)"
  },
  {
    id: "ENG-GR-1046",
    subject: "English",
    topic: "Grammar & Sentence Structure",
    text: "She has been working here ______ 2018.",
    options: [
      "for",
      "since",
      "during",
      "from"
    ],
    latex: false,
    correct: 1,
    solution: "\"Since\" is used with a point in time."
  },
  {
    id: "ENG-VS-1175",
    subject: "English",
    topic: "Vocabulary: Meaning & Synonyms",
    text: "Which word is a synonym for 'fervent'?",
    options: [
      "Passionate",
      "Detached",
      "Indifferent",
      "Cool"
    ],
    latex: false,
    correct: 0,
    solution: "'fervent' means showing strong and sincere feeling, so 'passionate' is closest in meaning; the other options are its opposites."
  }
];

/** What the browser gets before the answers are in: no key, no solution. */
export const sampleQuestions: SampleQuestion[] = SAMPLE.map(({ id, subject, topic, text, options, latex }) => ({
  id,
  subject,
  topic,
  text,
  options,
  latex,
}));

export const sampleKeys: SampleKey[] = SAMPLE.map(({ correct, solution }) => ({ correct, solution }));
