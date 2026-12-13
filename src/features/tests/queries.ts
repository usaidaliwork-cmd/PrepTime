import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { engineErrorCode } from "./errors";
import { uuidSchema } from "./schemas";
import type { ExamAttempt } from "./types";

/*
 * Reads for the test pages. All of them run as the logged-in student, so Row
 * Level Security decides what they can see (published tests, their own attempts).
 */

export type TemplateSection = {
  subject: string;
  count: number;
  topics?: string[] | null;
};

export type TemplateSummary = {
  id: string;
  slug: string;
  code: string;
  name: string;
  description: string;
  type: "full_mock" | "subject" | "topic" | "custom";
  duration_minutes: number;
  sections: TemplateSection[];
  marking_scheme: { correct?: number; wrong?: number; unanswered?: number };
  is_free: boolean;
};

const TEMPLATE_COLUMNS =
  "id, slug, code, name, description, type, duration_minutes, sections, marking_scheme, is_free";

export async function listTemplates(): Promise<TemplateSummary[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("test_templates")
    .select(TEMPLATE_COLUMNS)
    .eq("is_published", true)
    .order("sort_order")
    .order("name");
  if (error) throw new Error("Could not load tests");
  return (data ?? []) as TemplateSummary[];
}

export async function getTemplateBySlug(slug: string): Promise<TemplateSummary | null> {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("test_templates")
    .select(TEMPLATE_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  return (data as TemplateSummary | null) ?? null;
}

/** Subject display names by slug (e.g. mathematics -> Mathematics). */
export async function getSubjectNames(): Promise<Record<string, string>> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("subjects").select("slug, name");
  return Object.fromEntries((data ?? []).map((s) => [s.slug as string, s.name as string]));
}

export type SubjectWithTopics = {
  id: string;
  slug: string;
  name: string;
  topics: { id: string; name: string }[];
};

/** Subjects and their topics, for the topic practice form. */
export async function listSubjectsWithTopics(): Promise<SubjectWithTopics[]> {
  const supabase = await createSupabaseServerClient();
  const [{ data: subjects }, { data: topics }, { data: links }] = await Promise.all([
    supabase.from("subjects").select("id, slug, name").eq("is_active", true),
    supabase.from("topics").select("id, name, subject_id").is("parent_topic_id", null).order("name"),
    supabase.from("exam_subjects").select("subject_id, sort_order"),
  ]);
  const order = new Map((links ?? []).map((l) => [l.subject_id as string, l.sort_order as number]));
  return (subjects ?? [])
    .map((s) => ({
      id: s.id as string,
      slug: s.slug as string,
      name: s.name as string,
      topics: (topics ?? [])
        .filter((t) => t.subject_id === s.id)
        .map((t) => ({ id: t.id as string, name: t.name as string })),
    }))
    .filter((s) => s.topics.length > 0)
    .sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99) || a.name.localeCompare(b.name));
}

export type OpenAttempt = {
  id: string;
  name: string;
  code: string;
  template_id: string | null;
  ends_at: string;
};

/** The student's unfinished tests that still have time left. */
export async function listOpenAttempts(): Promise<OpenAttempt[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("attempts")
    .select("id, template_id, ends_at, template_snapshot->>name, template_snapshot->>code")
    .eq("status", "in_progress")
    .gt("ends_at", new Date().toISOString())
    .order("started_at", { ascending: false })
    .limit(10);
  return (data ?? []).map((a) => ({
    id: a.id as string,
    template_id: (a.template_id as string | null) ?? null,
    ends_at: a.ends_at as string,
    name: (a as { name?: string }).name ?? "Test",
    code: (a as { code?: string }).code ?? "",
  }));
}

export type AttemptResult =
  | { kind: "ok"; attempt: ExamAttempt }
  | { kind: "not-found" }
  | { kind: "error" };

/** Everything the exam screen needs, without answers (see get_attempt in migration 5). */
export async function getAttemptForExam(id: string): Promise<AttemptResult> {
  if (!uuidSchema.safeParse(id).success) return { kind: "not-found" };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_attempt", { p_attempt_id: id });
  if (error) {
    return engineErrorCode(error.message) === "attempt_not_found" ? { kind: "not-found" } : { kind: "error" };
  }
  return { kind: "ok", attempt: data as ExamAttempt };
}

export type AttemptRow = {
  id: string;
  status: "in_progress" | "submitted" | "expired";
  started_at: string;
  submitted_at: string | null;
  score: number | null;
  max_score: number | null;
  result_summary: ResultSummary | null;
  name: string;
  code: string;
};

export type ResultSummary = {
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  score: number;
  max_score: number;
  percentage: number;
  time_spent_seconds: number;
  avg_time_seconds: number;
  sections: {
    index: number;
    name: string;
    total: number;
    correct: number;
    wrong: number;
    unanswered: number;
    score: number;
    max_score: number;
    time_spent_seconds: number;
  }[];
};

/** One of the student's own attempts (RLS: only their own rows are visible). */
export async function getOwnAttempt(id: string): Promise<AttemptRow | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("attempts")
    .select(
      "id, status, started_at, submitted_at, score, max_score, result_summary, template_snapshot->>name, template_snapshot->>code",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as AttemptRow;
  return { ...row, score: row.score === null ? null : Number(row.score), max_score: row.max_score === null ? null : Number(row.max_score) };
}
