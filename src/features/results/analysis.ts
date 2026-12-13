/**
 * Turning stored results into feedback. Plain functions, no database or UI,
 * so they are easy to test (analysis.test.ts).
 */
import type { Counts, ResultSummary, TopicStat } from "./types";

/** The real test allows 180 minutes for 200 questions. */
export const REAL_TEST_SECONDS_PER_QUESTION = 54;

/** Fewer questions than this in one attempt cannot make a topic "weak" or "strong". */
export const MIN_QUESTIONS_FOR_VERDICT = 3;

/** Fewer answered questions than this over all attempts = "Not enough data". */
export const MIN_QUESTIONS_FOR_STATUS = 5;

export function percent(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

export function averageSeconds(totalSeconds: number, questions: number): number {
  return questions > 0 ? Math.round(totalSeconds / questions) : 0;
}

export type Verdict = {
  kind: "topic" | "subtopic";
  name: string;
  topic: string;
  topicId: string;
  correct: number;
  total: number;
  accuracy: number;
};

/**
 * Weakest and strongest topics and subtopics of one attempt. Only groups with
 * at least 3 questions count. "Weak" means below 80%, "strong" means 60% or
 * more, so a 30% topic is never called a strength.
 */
export function strengthsAndWeaknesses(summary: Pick<ResultSummary, "topics">, limit = 3) {
  const groups: Verdict[] = [];
  for (const t of summary.topics) {
    if (t.total >= MIN_QUESTIONS_FOR_VERDICT) {
      groups.push({ kind: "topic", name: t.name, topic: t.name, topicId: t.topic_id, correct: t.correct, total: t.total, accuracy: percent(t.correct, t.total) });
    }
    for (const s of t.subtopics) {
      // a topic with one subtopic would just repeat itself
      if (s.name && t.subtopics.length > 1 && s.total >= MIN_QUESTIONS_FOR_VERDICT) {
        groups.push({ kind: "subtopic", name: s.name, topic: t.name, topicId: t.topic_id, correct: s.correct, total: s.total, accuracy: percent(s.correct, s.total) });
      }
    }
  }
  const byWeakness = [...groups].sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);
  const weakest = byWeakness.filter((g) => g.accuracy < 80).slice(0, limit);
  const weakSet = new Set(weakest);
  const strongest = [...groups]
    .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total)
    .filter((g) => g.accuracy >= 60 && !weakSet.has(g))
    .slice(0, limit);
  /** judged: how many topics/subtopics had enough questions to judge at all */
  return { weakest, strongest, judged: groups.length };
}

export type Status = "strong" | "okay" | "weak" | "not-enough-data";

export function topicStatus(attempted: number, correct: number): Status {
  if (attempted < MIN_QUESTIONS_FOR_STATUS) return "not-enough-data";
  const p = percent(correct, attempted);
  if (p >= 80) return "strong";
  if (p >= 60) return "okay";
  return "weak";
}

export const STATUS_LABEL: Record<Status, string> = {
  strong: "Strong",
  okay: "Okay",
  weak: "Weak",
  "not-enough-data": "Not enough data",
};

export type Trend = "improving" | "steady" | "worse";

/**
 * Compares the most recent attempts with the earlier ones. Needs at least two
 * attempts and 3 answered questions on each side; otherwise null.
 * A change of 10 percentage points or more counts as improving or worse.
 */
export function trendOf(history: TopicStat["history"]): Trend | null {
  const entries = [...history].filter((h) => h.attempted > 0).sort((a, b) => a.at.localeCompare(b.at));
  if (entries.length < 2) return null;
  const recentCount = Math.min(3, Math.floor(entries.length / 2));
  const earlier = entries.slice(0, entries.length - recentCount);
  const recent = entries.slice(entries.length - recentCount);
  const sum = (xs: typeof entries) => xs.reduce((t, x) => ({ a: t.a + x.attempted, c: t.c + x.correct }), { a: 0, c: 0 });
  const e = sum(earlier);
  const r = sum(recent);
  if (e.a < 3 || r.a < 3) return null;
  const change = (r.c / r.a - e.c / e.a) * 100;
  if (change >= 10) return "improving";
  if (change <= -10) return "worse";
  return "steady";
}

/** Accuracy (0–100) per attempt, oldest first, for the small trend line. */
export function accuracySeries(history: TopicStat["history"], last = 10): number[] {
  return [...history]
    .filter((h) => h.attempted > 0)
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(-last)
    .map((h) => percent(h.correct, h.attempted));
}

export function accuracyOf(c: Pick<Counts, "correct" | "total">): number {
  return percent(c.correct, c.total);
}

export function formatSeconds(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const rest = s % 60;
  if (m < 60) return rest ? `${m} min ${rest} s` : `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}
