import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { settleMyOverdueAttempts } from "@/features/tests/settle";
import { addDays, dayKey } from "./days";
import { STREAK_LOOKBACK_DAYS } from "./streak";
import type { CatalogueTopic } from "./today";

/**
 * Questions answered per Pakistan calendar day, from the student's finished
 * tests (RLS: only their own). A test counts on the day it was finished.
 */
export async function getAnsweredByDay(today: string): Promise<Map<string, number>> {
  await settleMyOverdueAttempts();
  const supabase = await createSupabaseServerClient();
  // a day of margin for the time-zone offset
  const since = `${addDays(today, -(STREAK_LOOKBACK_DAYS + 1))}T00:00:00Z`;
  const { data } = await supabase
    .from("attempts")
    .select("submitted_at, correct:result_summary->correct, wrong:result_summary->wrong")
    .neq("status", "in_progress")
    .gte("submitted_at", since)
    .order("submitted_at", { ascending: false })
    .limit(2000);

  const byDay = new Map<string, number>();
  for (const row of (data ?? []) as { submitted_at: string | null; correct: unknown; wrong: unknown }[]) {
    if (!row.submitted_at) continue;
    const answered = (Number(row.correct) || 0) + (Number(row.wrong) || 0);
    if (answered <= 0) continue;
    const key = dayKey(new Date(row.submitted_at));
    byDay.set(key, (byDay.get(key) ?? 0) + answered);
  }
  return byDay;
}

/** Every topic of an active subject, with its share of the paper. */
export async function listCatalogueTopics(): Promise<CatalogueTopic[]> {
  const supabase = await createSupabaseServerClient();
  const [{ data: topics }, { data: subjects }] = await Promise.all([
    supabase.from("topics").select("id, name, subject_id, default_weight, sort_order"),
    supabase.from("subjects").select("id, name").eq("is_active", true),
  ]);
  const subjectName = new Map((subjects ?? []).map((s) => [s.id as string, s.name as string]));
  return (topics ?? [])
    .filter((t) => subjectName.has(t.subject_id as string))
    .map((t) => ({
      id: t.id as string,
      name: t.name as string,
      subject: subjectName.get(t.subject_id as string)!,
      weight: Number(t.default_weight) || 0,
      sortOrder: Number(t.sort_order) || 0,
    }));
}
