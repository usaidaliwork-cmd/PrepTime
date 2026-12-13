/** Shapes of the data the exam screen works with (from the get_attempt database function). */

export type AttemptStatus = "in_progress" | "submitted" | "expired";

export type ExamSection = {
  index: number;
  name: string;
  subject: string;
  has_latex: boolean;
  count: number;
};

export type ExamQuestion = {
  /** 0-based position in the whole attempt */
  position: number;
  section_index: number;
  text: string;
  /** the four options, already in this attempt's shuffled order */
  options: string[];
  has_latex: boolean;
  /** index (0–3) of the chosen option in `options`, or null */
  selected: number | null;
  marked: boolean;
  /** seconds spent on this question so far */
  time_spent: number;
  /** true once the student has opened the question (a response row exists) */
  visited: boolean;
};

export type ExamAttempt = {
  id: string;
  status: AttemptStatus;
  name: string;
  code: string;
  type: string;
  marks_per_question: number;
  started_at: string;
  ends_at: string;
  /** the database clock when this was loaded, to correct a wrong device clock */
  server_now: string;
  sections: ExamSection[];
  questions: ExamQuestion[];
};

/** One answer change, sent to the server. Sending the same item twice is harmless. */
export type SaveItem = {
  position: number;
  selected: number | null;
  marked: boolean;
  /** total seconds spent on the question so far */
  time: number;
};
