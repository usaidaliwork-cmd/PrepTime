/**
 * Moving around the test: Next / Prev / First / Last stay inside the current
 * section; Next Section / Prev Section jump between subjects.
 * Positions are 0-based across the whole attempt.
 */

export type QuestionRef = { position: number; section_index: number };

export type Status = "answered" | "answered-marked" | "marked" | "not-answered" | "not-visited";

/** Positions of every question in a section, in order. */
export function sectionPositions(questions: readonly QuestionRef[], section: number): number[] {
  return questions.filter((q) => q.section_index === section).map((q) => q.position);
}

/** 1-based number of a question inside its own section ("Question No: 3 of 25"). */
export function numberInSection(questions: readonly QuestionRef[], position: number): { n: number; of: number } {
  const q = questions.find((x) => x.position === position);
  if (!q) return { n: 0, of: 0 };
  const list = sectionPositions(questions, q.section_index);
  return { n: list.indexOf(position) + 1, of: list.length };
}

export type Move = "next" | "prev" | "first" | "last" | "next-section" | "prev-section";

/** Where a move goes from `position`, or null when it is not possible (the button is disabled). */
export function target(questions: readonly QuestionRef[], position: number, move: Move): number | null {
  const q = questions.find((x) => x.position === position);
  if (!q) return null;
  const list = sectionPositions(questions, q.section_index);
  const i = list.indexOf(position);
  const sections = [...new Set(questions.map((x) => x.section_index))].sort((a, b) => a - b);
  const s = sections.indexOf(q.section_index);
  switch (move) {
    case "next":
      return i < list.length - 1 ? list[i + 1] : null;
    case "prev":
      return i > 0 ? list[i - 1] : null;
    case "first":
      return i > 0 ? list[0] : null;
    case "last":
      return i < list.length - 1 ? list[list.length - 1] : null;
    case "next-section":
      return s < sections.length - 1 ? sectionPositions(questions, sections[s + 1])[0] : null;
    case "prev-section":
      return s > 0 ? sectionPositions(questions, sections[s - 1])[0] : null;
  }
}

/**
 * "Save" moves to the next question; at the end of a section it continues
 * with the next section. Null at the very last question.
 */
export function afterSave(questions: readonly QuestionRef[], position: number): number | null {
  return target(questions, position, "next") ?? target(questions, position, "next-section");
}

export function statusOf(q: { selected: number | null; marked: boolean; visited: boolean }): Status {
  if (q.selected !== null) return q.marked ? "answered-marked" : "answered";
  if (q.marked) return "marked";
  return q.visited ? "not-answered" : "not-visited";
}

/** Answered / unanswered counts per section, for the finish confirmation. */
export function sectionSummary(
  questions: readonly (QuestionRef & { selected: number | null; marked: boolean })[],
  sectionCount: number,
): { answered: number; unanswered: number; marked: number }[] {
  return Array.from({ length: sectionCount }, (_, s) => {
    const list = questions.filter((q) => q.section_index === s);
    const answered = list.filter((q) => q.selected !== null).length;
    return { answered, unanswered: list.length - answered, marked: list.filter((q) => q.marked).length };
  });
}
