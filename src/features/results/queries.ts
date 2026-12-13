import "server-only";
import { engineErrorCode } from "@/features/tests/errors";
import { uuidSchema } from "@/features/tests/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { settleMyOverdueAttempts } from "@/features/tests/settle";
import type { Review, TopicStat } from "./types";

/*
 * Reads for results, history and progress. All run as the logged-in student:
 * Row Level Security limits them to the student's own attempts and stats.
 */

export type ReviewResult = { kind: "ok"; review: Review } | { kind: "not-found" } | { kind: "in-progress" };

/** Answers and solutions; the database refuses while the test is still running. */
export async function getReview(id: string): Promise<ReviewResult> {
  if (!uuidSchema.safeParse(id).success) return { kind: "not-found" };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_attempt_review", { p_attempt_id: id });
  if (error) {
    if (error.message.includes("attempt_in_progress")) return { kind: "in-progress" };
    if (engineErrorCode(error.message) === "attempt_not_found") return { kind: "not-found" };
    throw new Error("Could not load the review");
  }
  return { kind: "ok", review: data as Review };
}

export type Percentile = { percentile: number | null; compared: number; needed: number };

export async function getPercentile(id: string): Promise<Percentile | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_attempt_percentile", { p_attempt_id: id });
  return error ? null : (data as Percentile);
}

export type HistoryRow = {
  id: string;
  status: "in_progress" | "submitted" | "expired";
  started_at: string;
  submitted_at: string | null;
  score: number | null;
  max_score: number | null;
  percentage: number | null;
  total: number | null;
  name: string;
  code: string;
  type: string;
};

const HISTORY_COLUMNS =
  "id, status, started_at, submitted_at, score, max_score, percentage:result_summary->percentage, total:result_summary->total, name:template_snapshot->>name, code:template_snapshot->>code, type:template_snapshot->>type";

function toHistoryRow(r: Record<string, unknown>): HistoryRow {
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return {
    id: r.id as string,
    status: r.status as HistoryRow["status"],
    started_at: r.started_at as string,
    submitted_at: (r.submitted_at as string | null) ?? null,
    score: num(r.score),
    max_score: num(r.max_score),
    percentage: num(r.percentage),
    total: num(r.total),
    name: (r.name as string) ?? "Test",
    code: (r.code as string) ?? "",
    type: (r.type as string) ?? "",
  };
}

/** Past attempts, newest first, a page at a time. */
export async function listHistory(page: number, pageSize = 20): Promise<{ rows: HistoryRow[]; total: number }> {
  await settleMyOverdueAttempts();
  const supabase = await createSupabaseServerClient();
  const from = (page - 1) * pageSize;
  const { data, count } = await supabase
    .from("attempts")
    .select(HISTORY_COLUMNS, { count: "exact" })
    .order("started_at", { ascending: false })
    .range(from, from + pageSize - 1);
  return { rows: (data ?? []).map((r) => toHistoryRow(r as Record<string, unknown>)), total: count ?? 0 };
}

/** Finished attempts, oldest first, for the progress chart. */
export async function listFinishedAttempts(limit = 30): Promise<HistoryRow[]> {
  await settleMyOverdueAttempts();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("attempts")
    .select(HISTORY_COLUMNS)
    .neq("status", "in_progress")
    .order("started_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((r) => toHistoryRow(r as Record<string, unknown>)).reverse();
}

export type ProgressTopic = {
  topicId: string;
  topic: string;
  subjectId: string;
  subject: string;
  stat: TopicStat;
  subtopics: TopicStat[];
};

/** Every topic the student has answered questions in, with its subtopics. */
export async function getTopicProgress(): Promise<{ subjects: { id: string; name: string }[]; topics: ProgressTopic[] }> {
  await settleMyOverdueAttempts();
  const supabase = await createSupabaseServerClient();
  const [{ data: stats }, { data: topics }, { data: subjects }] = await Promise.all([
    supabase.from("user_topic_stats").select("topic_id, subtopic, attempted, correct, total_time_seconds, history"),
    supabase.from("topics").select("id, name, subject_id"),
    supabase.from("subjects").select("id, name").eq("is_active", true),
  ]);
  const topicById = new Map((topics ?? []).map((t) => [t.id as string, t]));
  const subjectById = new Map((subjects ?? []).map((s) => [s.id as string, s.name as string]));

  const result: ProgressTopic[] = [];
  const all = (stats ?? []) as TopicStat[];
  for (const stat of all.filter((s) => s.subtopic === "")) {
    const t = topicById.get(stat.topic_id);
    if (!t || !subjectById.has(t.subject_id as string)) continue;
    result.push({
      topicId: stat.topic_id,
      topic: t.name as string,
      subjectId: t.subject_id as string,
      subject: subjectById.get(t.subject_id as string)!,
      stat,
      subtopics: all.filter((s) => s.topic_id === stat.topic_id && s.subtopic !== "").sort((a, b) => a.subtopic.localeCompare(b.subtopic)),
    });
  }
  const usedSubjects = new Set(result.map((r) => r.subjectId));
  return {
    subjects: (subjects ?? [])
      .filter((s) => usedSubjects.has(s.id as string))
      .map((s) => ({ id: s.id as string, name: s.name as string })),
    topics: result,
  };
}
