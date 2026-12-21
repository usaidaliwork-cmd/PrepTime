export type QuizQuestion = { id: string; subject: string; topic: string; text: string; options: string[]; latex: boolean };

/** Sent for one question only, after the visitor has picked an option. `correct` is an index into `options`. */
export type QuizKey = { correct: number; solution: string };
