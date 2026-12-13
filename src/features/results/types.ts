/** Shapes of stored results (attempts.result_summary, written once by the database at grading). */

export type Counts = {
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  time_spent_seconds: number;
};

export type SubtopicResult = Counts & { name: string };

export type TopicResult = Counts & {
  topic_id: string;
  name: string;
  section_index: number;
  subtopics: SubtopicResult[];
};

export type SectionResult = Counts & {
  index: number;
  subject: string;
  name: string;
  score: number;
  max_score: number;
};

export type ResultSummary = Counts & {
  version: number;
  score: number;
  max_score: number;
  percentage: number;
  avg_time_seconds: number;
  sections: SectionResult[];
  topics: TopicResult[];
  slowest: { position: number; seconds: number }[];
  too_fast_wrong: number[];
};

/** One question on the review page (from get_attempt_review, only after the test). */
export type ReviewQuestion = {
  position: number;
  section_index: number;
  external_id: string;
  topic_id: string;
  topic: string;
  subtopic: string;
  difficulty: "easy" | "medium" | "hard";
  text: string;
  options: string[];
  has_latex: boolean;
  selected: number | null;
  correct: number;
  solution: string;
  marked: boolean;
  time_spent: number;
};

export type Review = {
  id: string;
  status: "submitted" | "expired";
  name: string;
  code: string;
  sections: { index: number; name: string; subject: string }[];
  questions: ReviewQuestion[];
};

/** One row of user_topic_stats. subtopic '' = the whole topic. */
export type TopicStat = {
  topic_id: string;
  subtopic: string;
  attempted: number;
  correct: number;
  total_time_seconds: number;
  history: { attempt_id: string; at: string; attempted: number; correct: number }[];
};
