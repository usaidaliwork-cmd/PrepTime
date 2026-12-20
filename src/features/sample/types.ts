export type SampleQuestion = {
  id: string;
  subject: string;
  topic: string;
  text: string;
  options: string[];
  latex: boolean;
};

/** Sent only after the answers are handed in. `correct` is an index into `options`. */
export type SampleKey = { correct: number; solution: string };

/** One entry per question: the chosen option, or null when skipped. */
export type SampleAnswers = (number | null)[];
