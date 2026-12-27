import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TemplateInput } from "./schemas";

/*
 * Reads for the admin panel. They run as the logged-in admin; row-level
 * security lets admins read everything. Every page also calls requireAdmin().
 */

export type Subject = { id: string; slug: string; name: string; code: string; has_latex: boolean; is_active: boolean };
export type Topic = { id: string; subject_id: string; name: string; default_weight: number; sort_order: number };

export async function listSubjects(): Promise<Subject[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("subjects").select("id, slug, name, code, has_latex, is_active").order("name");
  if (error) throw new Error("Could not load subjects");
  return data as Subject[];
}

export async function listTopics(): Promise<Topic[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("topics")
    .select("id, subject_id, name, default_weight, sort_order")
    .is("parent_topic_id", null)
    .order("name");
  if (error) throw new Error("Could not load topics");
  return (data as Topic[]).map((t) => ({ ...t, default_weight: Number(t.default_weight) }));
}

// ---------- questions ----------

export type QuestionFilters = {
  subject?: string;
  topic?: string;
  subtopic?: string;
  difficulty?: string;
  status?: "active" | "inactive" | "all";
  q?: string;
  page: number;
};

export type QuestionRow = {
  external_id: string;
  version: number;
  subject_id: string;
  topic_id: string;
  subtopic: string;
  difficulty: string;
  question_text: string;
  is_active: boolean;
  source: string;
  updated_at: string;
};

export const QUESTION_PAGE_SIZE = 50;

/** Escape % and _ so a search term is matched literally. */
const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export async function listQuestions(f: QuestionFilters): Promise<{ rows: QuestionRow[]; total: number }> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("questions")
    .select("external_id, version, subject_id, topic_id, subtopic, difficulty, question_text, is_active, source, updated_at", { count: "exact" })
    .eq("is_current", true);
  if (f.subject) query = query.eq("subject_id", f.subject);
  if (f.topic) query = query.eq("topic_id", f.topic);
  if (f.subtopic !== undefined) query = query.eq("subtopic", f.subtopic);
  if (f.difficulty) query = query.eq("difficulty", f.difficulty);
  if (f.status === "active") query = query.eq("is_active", true);
  if (f.status === "inactive") query = query.eq("is_active", false);
  const q = f.q?.trim();
  if (q) {
    // an ID-looking search matches IDs (prefix), anything else the question text
    query = /^[A-Za-z0-9]+-[A-Za-z0-9-]*$/.test(q)
      ? query.ilike("external_id", `${likeEscape(q.toUpperCase())}%`)
      : query.ilike("question_text", `%${likeEscape(q)}%`);
  }
  const from = (f.page - 1) * QUESTION_PAGE_SIZE;
  const { data, count, error } = await query.order("external_id").range(from, from + QUESTION_PAGE_SIZE - 1);
  if (error) throw new Error("Could not load questions");
  return { rows: data as QuestionRow[], total: count ?? 0 };
}

export type QuestionDetail = QuestionRow & {
  style: string | null;
  options: string[];
  has_latex: boolean;
  correct_option: number;
  solution: string;
  versions: { version: number; created_at: string; source: string }[];
  /** finished answers to the current version */
  stats: { answered: number; correct: number; picks: number[] };
};

export async function getQuestion(externalId: string): Promise<QuestionDetail | null> {
  if (!/^[A-Z0-9]+(-[A-Z0-9]+)+$/.test(externalId)) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("questions")
    .select("id, external_id, version, is_current, subject_id, topic_id, subtopic, difficulty, style, question_text, options, has_latex, is_active, source, created_at, updated_at, question_keys(correct_option, solution)")
    .eq("external_id", externalId)
    .order("version", { ascending: false });
  if (error) throw new Error("Could not load the question");
  const rows = data as (QuestionRow & {
    id: string;
    is_current: boolean;
    style: string | null;
    options: string[];
    has_latex: boolean;
    created_at: string;
    question_keys: { correct_option: number; solution: string } | { correct_option: number; solution: string }[] | null;
  })[];
  const current = rows.find((r) => r.is_current);
  if (!current) return null;
  const key = Array.isArray(current.question_keys) ? current.question_keys[0] : current.question_keys;

  // how students answered this version (finished tests only)
  const { data: responses } = await supabase
    .from("responses")
    .select("selected_option, attempts!inner(status)")
    .eq("question_id", current.id)
    .neq("attempts.status", "in_progress")
    .not("selected_option", "is", null)
    .limit(5000);
  const picks = [0, 0, 0, 0];
  for (const r of (responses ?? []) as { selected_option: number }[]) picks[r.selected_option]++;
  const answered = picks.reduce((a, b) => a + b, 0);

  return {
    external_id: current.external_id,
    version: current.version,
    subject_id: current.subject_id,
    topic_id: current.topic_id,
    subtopic: current.subtopic,
    difficulty: current.difficulty,
    question_text: current.question_text,
    is_active: current.is_active,
    source: current.source,
    updated_at: current.updated_at,
    style: current.style,
    options: current.options,
    has_latex: current.has_latex,
    correct_option: key?.correct_option ?? 0,
    solution: key?.solution ?? "",
    versions: rows.map((r) => ({ version: r.version, created_at: r.created_at, source: r.source })),
    stats: { answered, correct: key ? picks[key.correct_option] : 0, picks },
  };
}

/** Subtopics with question counts, for the topics page. */
export async function listSubtopicCounts(): Promise<{ topic_id: string; subtopic: string; n: number; inactive: number }[]> {
  const supabase = await createSupabaseServerClient();
  const out = new Map<string, { topic_id: string; subtopic: string; n: number; inactive: number }>();
  // ~6,000 rows at most per page of 1,000: read in pages
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("questions")
      .select("topic_id, subtopic, is_active")
      .eq("is_current", true)
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error("Could not count questions");
    for (const r of data as { topic_id: string; subtopic: string; is_active: boolean }[]) {
      const k = `${r.topic_id}\u0000${r.subtopic}`;
      const e = out.get(k) ?? { topic_id: r.topic_id, subtopic: r.subtopic, n: 0, inactive: 0 };
      e.n++;
      if (!r.is_active) e.inactive++;
      out.set(k, e);
    }
    if (data.length < 1000) break;
  }
  return [...out.values()];
}

// ---------- templates ----------

export type TemplateRow = TemplateInput & { id: string; exam_id: string; updated_at: string };

export async function listAllTemplates(): Promise<TemplateRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("test_templates")
    .select("id, exam_id, slug, code, name, description, type, duration_minutes, sections, marking_scheme, is_published, is_free, required_product, sort_order, updated_at")
    .order("sort_order")
    .order("name");
  if (error) throw new Error("Could not load tests");
  return data as TemplateRow[];
}

export async function getTemplateById(id: string): Promise<TemplateRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("test_templates")
    .select("id, exam_id, slug, code, name, description, type, duration_minutes, sections, marking_scheme, is_published, is_free, required_product, sort_order, updated_at")
    .eq("id", id)
    .maybeSingle();
  return (data as TemplateRow | null) ?? null;
}

export async function listProducts(): Promise<{ slug: string; name: string }[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("products").select("slug, name").order("name");
  return (data ?? []) as { slug: string; name: string }[];
}

// ---------- settings, stats, audit ----------

export type Setting = { key: string; value: unknown; is_public: boolean; updated_at: string };

export async function listSettings(): Promise<Setting[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("settings").select("key, value, is_public, updated_at").order("key");
  if (error) throw new Error("Could not load settings");
  return data as Setting[];
}

export type StatQuestion = {
  external_id: string;
  version: number;
  subject: string;
  topic: string;
  text: string;
  answered: number;
  correct: number;
  accuracy: number;
  correct_option: number;
  top_wrong: number | null;
  top_wrong_pct: number;
};

export type AdminStats = {
  users: number;
  admins: number;
  new_users_7d: number;
  attempts: number;
  finished: number;
  in_progress: number;
  active_questions: number;
  inactive_questions: number;
  min_answers: number;
  per_day: { date: string; started: number; finished: number }[];
  hardest: StatQuestion[];
  suspicious: StatQuestion[];
};

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_stats", { p_days: 30, p_min_answers: 10 });
  if (error) throw new Error("Could not load stats");
  return data as AdminStats;
}

export type BookTotal = { book: string; total: number; last_7_days: number; today: number };

/** Clicks on Download or Open per book, counted since 27 Dec 2026. */
export async function getBookTotals(): Promise<BookTotal[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("book_download_totals");
  if (error) throw new Error("Could not load book downloads");
  return data as BookTotal[];
}

export type AuditEntry = { id: number; action: string; target: string; details: Record<string, unknown>; created_at: string; admin: string };

export async function listAudit(limit = 30): Promise<AuditEntry[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("admin_audit_log")
    .select("id, action, target, details, created_at, profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error("Could not load the log");
  type Row = Omit<AuditEntry, "admin"> & { profiles: { full_name: string | null } | { full_name: string | null }[] | null };
  return (data as unknown as Row[]).map((r) => ({
    id: r.id,
    action: r.action,
    target: r.target,
    details: r.details,
    created_at: r.created_at,
    admin: (Array.isArray(r.profiles) ? r.profiles[0]?.full_name : r.profiles?.full_name) || "Admin",
  }));
}
