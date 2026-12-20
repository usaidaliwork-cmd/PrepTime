import type { ExamAttempt } from "@/features/tests/types";
import type { SampleQuestion } from "./types";

/** The real NET gives 180 minutes for 200 questions: 54 seconds each. */
export const SECONDS_PER_QUESTION = 54;

/** The sample in the shape the exam screen expects. Questions must already be grouped by subject. */
export function buildSampleAttempt(questions: SampleQuestion[], startedAt: number | null): ExamAttempt {
  const subjects = [...new Set(questions.map((q) => q.subject))];
  const start = startedAt === null ? "" : new Date(startedAt).toISOString();
  const end = startedAt === null ? "" : new Date(startedAt + questions.length * SECONDS_PER_QUESTION * 1000).toISOString();
  return {
    id: "sample",
    status: "in_progress",
    name: "NET Engineering Free Sample",
    code: "SAMPLE",
    type: "sample",
    marks_per_question: 1,
    started_at: start,
    ends_at: end,
    server_now: start,
    sections: subjects.map((subject, index) => {
      const own = questions.filter((q) => q.subject === subject);
      return { index, name: subject, subject, has_latex: own.some((q) => q.latex), count: own.length };
    }),
    questions: questions.map((q, position) => ({
      position,
      section_index: subjects.indexOf(q.subject),
      text: q.text,
      options: q.options,
      has_latex: q.latex,
      selected: null,
      marked: false,
      time_spent: 0,
      visited: false,
    })),
  };
}
