/**
 * Question bank import: validation, normalisation and topic weightage.
 * Pure functions with no database access, so they are unit-tested and shared
 * by the command-line importer (scripts/import-questions.ts) and, later, the
 * admin panel's bulk import.
 *
 * Only relative imports here: the command-line script runs this file directly with Node.
 */
import { createHash } from "node:crypto";
import { z } from "../../../lib/zod.ts";

export const ANSWER_LETTERS = ["A", "B", "C", "D"] as const;

/** One question exactly as it appears in the bank JSON files (PROJECT.md section 3). */
export const rawQuestionSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[A-Z0-9]+(-[A-Z0-9]+)+$/, "id must look like MATH-TR-1001"),
  topic: z.string().trim().min(1, "topic is empty").max(120),
  subtopic: z.string().trim().max(200).default(""),
  difficulty: z.enum(["easy", "medium", "hard"]),
  style: z.string().trim().max(100).optional(),
  question: z.string().trim().min(1, "question text is empty").max(5000),
  options: z
    .array(z.string().trim().min(1, "an option is empty").max(1000))
    .length(4, "must have exactly 4 options")
    .refine((opts) => new Set(opts).size === 4, "options must all be different"),
  answer: z.enum(ANSWER_LETTERS, { message: "answer must be A, B, C or D" }),
  solution: z.string().trim().max(5000).default(""),
});
export type RawQuestion = z.input<typeof rawQuestionSchema>;

/** A validated question, ready for the database import function. */
export type ImportQuestion = {
  external_id: string;
  topic: string;
  subtopic: string;
  difficulty: "easy" | "medium" | "hard";
  style: string | null;
  question_text: string;
  options: string[];
  has_latex: boolean;
  correct_option: number;
  solution: string;
  content_hash: string;
};

export type Problem = { id: string; level: "error" | "warning"; message: string };

const LATEX = /(?<!\\)\$[^$]+(?<!\\)\$/;

/** True if the text contains $...$ LaTeX. */
export function hasLatex(...texts: string[]): boolean {
  return texts.some((t) => LATEX.test(t));
}

/** Number of unescaped $ signs is odd = a broken formula. */
function unbalancedDollars(text: string): boolean {
  return (text.match(/(?<!\\)\$/g) ?? []).length % 2 === 1;
}

/** HTML-looking tags outside $...$ formulas (formulas like $0<e<1$ are fine). */
function looksLikeHtml(text: string): boolean {
  const withoutMath = text.replace(/(?<!\\)\$[^$]*(?<!\\)\$/g, "");
  return /<\/?[a-zA-Z][^>]*>/.test(withoutMath);
}

/** Stable fingerprint of everything that defines a question, used to detect changes on re-import. */
export function contentHash(q: Omit<ImportQuestion, "content_hash" | "has_latex" | "external_id">): string {
  const canonical = JSON.stringify([
    q.topic,
    q.subtopic,
    q.difficulty,
    q.style,
    q.question_text,
    q.options,
    q.correct_option,
    q.solution,
  ]);
  return createHash("sha256").update(canonical).digest("hex");
}

export type ValidationResult = {
  questions: ImportQuestion[];
  problems: Problem[];
};

/**
 * Validate a whole bank file for one subject.
 * Questions with errors are left out; warnings are reported but imported.
 */
export function validateBank(input: unknown, subjectCode: string): ValidationResult {
  const problems: Problem[] = [];
  const questions: ImportQuestion[] = [];

  if (!Array.isArray(input)) {
    return { questions, problems: [{ id: "(file)", level: "error", message: "file is not a JSON array" }] };
  }

  const seenIds = new Set<string>();
  const seenContent = new Map<string, string>();

  input.forEach((item, index) => {
    const label =
      item && typeof item === "object" && "id" in item && typeof item.id === "string" ? item.id : `#${index + 1}`;
    const parsed = rawQuestionSchema.safeParse(item);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const where = issue.path.length ? `${issue.path.join(".")}: ` : "";
        problems.push({ id: label, level: "error", message: `${where}${issue.message}` });
      }
      return;
    }
    const q = parsed.data;

    if (seenIds.has(q.id)) {
      problems.push({ id: q.id, level: "error", message: "duplicate id in this file (second copy skipped)" });
      return;
    }
    seenIds.add(q.id);

    if (q.id.split("-")[0] !== subjectCode) {
      problems.push({ id: q.id, level: "error", message: `id should start with ${subjectCode}-` });
      return;
    }

    const texts = [q.question, ...q.options, q.solution];
    if (texts.some(unbalancedDollars)) {
      problems.push({ id: q.id, level: "warning", message: "odd number of $ signs: a formula may be broken" });
    }
    if (texts.some(looksLikeHtml)) {
      problems.push({ id: q.id, level: "warning", message: "contains HTML-like tags; they will be shown as plain text" });
    }

    // Same stem AND same options = a real duplicate (same stem with different options is fine).
    const contentKey = `${q.question}\u0000${[...q.options].sort().join("\u0000")}`;
    const firstId = seenContent.get(contentKey);
    if (firstId) {
      problems.push({ id: q.id, level: "warning", message: `same question and options as ${firstId}` });
    } else {
      seenContent.set(contentKey, q.id);
    }

    const base = {
      topic: q.topic,
      subtopic: q.subtopic,
      difficulty: q.difficulty,
      style: q.style ?? null,
      question_text: q.question,
      options: q.options,
      correct_option: ANSWER_LETTERS.indexOf(q.answer),
      solution: q.solution,
    };
    questions.push({
      external_id: q.id,
      ...base,
      has_latex: hasLatex(...texts),
      content_hash: contentHash(base),
    });
  });

  return { questions, problems };
}

/**
 * Read topic weights (percent of a subject section) from a *_weightage.json file.
 * Supports the three formats in the bank:
 *   { topics: { "<name>": { percent } } }               (Mathematics)
 *   { topic_pct: { "<name>": percent } }                (Physics)
 *   { allocation_1200: { "<name>": count } } or final_bank.topic_counts (English)
 * Returns weights normalised to add up to 100.
 */
export function parseWeightage(input: unknown): Record<string, number> {
  const raw: Record<string, number> = {};
  const obj = (input ?? {}) as Record<string, unknown>;
  const asRecord = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : null);

  const topics = asRecord(obj.topics);
  const topicPct = asRecord(obj.topic_pct);
  const counts = asRecord(obj.allocation_1200) ?? asRecord(asRecord(obj.final_bank)?.topic_counts);

  if (topics) {
    for (const [name, v] of Object.entries(topics)) {
      const pct = asRecord(v)?.percent ?? asRecord(v)?.count;
      if (typeof pct === "number") raw[name] = pct;
    }
  } else if (topicPct) {
    for (const [name, v] of Object.entries(topicPct)) if (typeof v === "number") raw[name] = v;
  } else if (counts) {
    for (const [name, v] of Object.entries(counts)) if (typeof v === "number") raw[name] = v;
  }

  const total = Object.values(raw).reduce((a, b) => a + b, 0);
  if (total <= 0) return {};
  return Object.fromEntries(
    Object.entries(raw).map(([name, v]) => [name, Math.round((v / total) * 100 * 1000) / 1000]),
  );
}

/** Counts per topic and per difficulty, for the import report. */
export function summarise(questions: ImportQuestion[]) {
  const byTopic: Record<string, number> = {};
  const byDifficulty: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
  for (const q of questions) {
    byTopic[q.topic] = (byTopic[q.topic] ?? 0) + 1;
    byDifficulty[q.difficulty] += 1;
  }
  return { total: questions.length, byTopic, byDifficulty };
}
