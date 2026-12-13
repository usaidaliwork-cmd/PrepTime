"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "@/lib/zod";
import { requireAdmin } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { adminErrorMessage } from "./errors";
import { hasLatex, summarise, validateBank, type Problem } from "./import/questions";
import { parseSettingValue, questionFormSchema, templateSchema } from "./schemas";

/*
 * Admin server actions. Each one checks the admin role on the server first;
 * the database functions check it again and write the audit log.
 */

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

const uuid = z.uuid();

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    out[key] ??= issue.message;
  }
  return out;
}

const refreshAdmin = () => revalidatePath("/admin", "layout");

// ---------- questions ----------

export async function saveQuestionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const editing = String(formData.get("editing") ?? "");
  const parsed = questionFormSchema.safeParse({
    externalId: editing || String(formData.get("externalId") ?? ""),
    subjectId: formData.get("subjectId"),
    topicId: formData.get("topicId"),
    subtopic: formData.get("subtopic") ?? "",
    difficulty: formData.get("difficulty"),
    style: formData.get("style") ?? "",
    questionText: formData.get("questionText") ?? "",
    options: [0, 1, 2, 3].map((i) => String(formData.get(`option${i}`) ?? "")),
    correctOption: formData.get("correctOption") ?? "",
    solution: formData.get("solution") ?? "",
  });
  if (!parsed.success) return { message: "Please fix the marked fields.", errors: fieldErrors(parsed.error) };
  const q = parsed.data;
  if (formData.get("correctOption") === null) return { message: "Please fix the marked fields.", errors: { correctOption: "Choose the correct option" } };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_save_question", {
    p_external_id: q.externalId || null,
    p_data: {
      subject_id: q.subjectId,
      topic_id: q.topicId,
      subtopic: q.subtopic,
      difficulty: q.difficulty,
      style: q.style,
      question_text: q.questionText,
      options: q.options,
      correct_option: q.correctOption,
      solution: q.solution,
      has_latex: hasLatex(q.questionText, ...q.options, q.solution),
    },
  });
  if (error) return { message: adminErrorMessage(error.message) };
  const saved = data as { external_id: string; version: number; changed: boolean };
  refreshAdmin();
  redirect(`/admin/questions/${saved.external_id}?saved=${saved.changed ? saved.version : "same"}`);
}

export async function setQuestionActiveAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("externalId") ?? "");
  const active = formData.get("active") === "true";
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_set_question_active", { p_external_id: id, p_active: active });
  if (error) return { message: adminErrorMessage(error.message) };
  refreshAdmin();
  return { ok: true, message: active ? "Question is active again." : "Question deactivated: it will not appear in new tests." };
}

const moveSchema = z.object({
  ids: z.array(z.string().regex(/^[A-Z0-9]+(-[A-Z0-9]+)+$/)).min(1, "Tick at least one question").max(500),
  topicId: z.uuid("Choose a topic"),
  subtopic: z.string().trim().max(200),
});

export async function moveQuestionsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = moveSchema.safeParse({
    ids: formData.getAll("ids").map(String),
    topicId: formData.get("topicId"),
    subtopic: formData.get("subtopic") ?? "",
  });
  if (!parsed.success) return { message: parsed.error.issues[0].message };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_move_questions", {
    p_external_ids: parsed.data.ids,
    p_topic_id: parsed.data.topicId,
    p_subtopic: parsed.data.subtopic || null,
  });
  if (error) return { message: adminErrorMessage(error.message) };
  refreshAdmin();
  return { ok: true, message: `Moved ${data} question${data === 1 ? "" : "s"}.` };
}

// ---------- bulk import (sent in chunks by the browser) ----------

export type ImportChunkResult = {
  ok: boolean;
  message?: string;
  valid: number;
  problems: Problem[];
  summary: ReturnType<typeof summarise>;
  preview?: { new: number; changed: number; unchanged: number; protected: string[]; changed_ids: string[]; new_topics: string[] };
  result?: { inserted: number; updated: number; unchanged: number; protected_admin_edits: string[] };
};

const chunkSchema = z.object({ subjectId: z.uuid(), items: z.array(z.unknown()).min(1).max(500), apply: z.boolean() });

/** Validate one chunk of a bank file; then preview it (dry run) or import it. */
export async function importChunkAction(subjectId: string, items: unknown[], apply: boolean): Promise<ImportChunkResult> {
  await requireAdmin();
  const empty = { valid: 0, problems: [], summary: summarise([]) };
  const parsed = chunkSchema.safeParse({ subjectId, items, apply });
  if (!parsed.success) return { ok: false, message: "This batch could not be read.", ...empty };

  const supabase = await createSupabaseServerClient();
  const { data: subject } = await supabase.from("subjects").select("code").eq("id", subjectId).maybeSingle();
  if (!subject) return { ok: false, message: "Unknown subject.", ...empty };

  const { questions, problems } = validateBank(parsed.data.items, subject.code as string);
  const base = { valid: questions.length, problems, summary: summarise(questions) };
  if (questions.length === 0) return { ok: true, ...base };

  if (!apply) {
    const { data, error } = await supabase.rpc("admin_import_preview", { p_subject_id: subjectId, p_questions: questions });
    if (error) return { ok: false, message: adminErrorMessage(error.message), ...base };
    return { ok: true, ...base, preview: data as ImportChunkResult["preview"] };
  }
  const { data, error } = await supabase.rpc("admin_import_questions", { p_subject_id: subjectId, p_questions: questions });
  if (error) return { ok: false, message: adminErrorMessage(error.message), ...base };
  refreshAdmin();
  return { ok: true, ...base, result: data as ImportChunkResult["result"] };
}

// ---------- topics ----------

const weight = z.coerce.number().min(0, "0 to 100").max(100, "0 to 100");

export async function createTopicAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z
    .object({ subjectId: z.uuid("Choose a subject"), name: z.string().trim().min(1, "Give the topic a name").max(120), weight })
    .safeParse({ subjectId: formData.get("subjectId"), name: formData.get("name"), weight: formData.get("weight") || 0 });
  if (!parsed.success) return { message: parsed.error.issues[0].message };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_create_topic", { p_subject_id: parsed.data.subjectId, p_name: parsed.data.name, p_weight: parsed.data.weight });
  if (error) return { message: adminErrorMessage(error.message) };
  refreshAdmin();
  return { ok: true, message: `Added "${parsed.data.name}".` };
}

export async function updateTopicAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z
    .object({ topicId: z.uuid(), name: z.string().trim().min(1, "Name cannot be empty").max(120), weight })
    .safeParse({ topicId: formData.get("topicId"), name: formData.get("name"), weight: formData.get("weight") });
  if (!parsed.success) return { message: parsed.error.issues[0].message };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_update_topic", { p_topic_id: parsed.data.topicId, p_name: parsed.data.name, p_weight: parsed.data.weight });
  if (error) return { message: adminErrorMessage(error.message) };
  refreshAdmin();
  return { ok: true, message: "Saved." };
}

export async function mergeTopicsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const from = uuid.safeParse(formData.get("fromId"));
  const into = uuid.safeParse(formData.get("intoId"));
  if (!from.success || !into.success) return { message: "Choose the topic to merge into." };
  if (from.data === into.data) return { message: "Choose a different topic." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_merge_topics", { p_from: from.data, p_into: into.data });
  if (error) return { message: adminErrorMessage(error.message) };
  refreshAdmin();
  return { ok: true, message: "Topics merged." };
}

export async function moveSubtopicAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z
    .object({ fromId: z.uuid(), subtopic: z.string().max(200), toId: z.uuid("Choose a topic"), newSubtopic: z.string().trim().max(200) })
    .safeParse({ fromId: formData.get("fromId"), subtopic: formData.get("subtopic") ?? "", toId: formData.get("toId"), newSubtopic: formData.get("newSubtopic") ?? "" });
  if (!parsed.success) return { message: parsed.error.issues[0].message };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_move_subtopic", {
    p_from: parsed.data.fromId,
    p_subtopic: parsed.data.subtopic,
    p_to: parsed.data.toId,
    p_new_subtopic: parsed.data.newSubtopic || null,
  });
  if (error) return { message: adminErrorMessage(error.message) };
  refreshAdmin();
  return { ok: true, message: `Moved ${data} question${data === 1 ? "" : "s"}.` };
}

// ---------- templates ----------

export async function saveTemplateAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id && !uuid.safeParse(id).success) return { message: "Unknown test." };
  let payload: unknown;
  try {
    payload = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { message: "The form could not be read." };
  }
  const parsed = templateSchema.safeParse(payload);
  if (!parsed.success) return { message: "Please fix the marked fields.", errors: fieldErrors(parsed.error) };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_save_template", { p_id: id || null, p_data: parsed.data });
  if (error) return { message: adminErrorMessage(error.message) };
  refreshAdmin();
  revalidatePath("/tests", "layout");
  redirect(`/admin/templates/${data}?saved=1`);
}

export async function deleteTemplateAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = uuid.safeParse(formData.get("id"));
  if (!id.success) return { message: "Unknown test." };
  if (formData.get("confirm") !== "DELETE") return { message: "Type DELETE to confirm." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_delete_template", { p_id: id.data });
  if (error) return { message: adminErrorMessage(error.message) };
  refreshAdmin();
  redirect("/admin/templates?deleted=1");
}

// ---------- settings ----------

export async function setSettingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const key = String(formData.get("key") ?? "");
  if (!/^[a-z0-9_]+$/.test(key)) return { message: "Unknown setting." };
  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase.from("settings").select("value").eq("key", key).maybeSingle();
  if (!current) return { message: "Unknown setting." };
  const value = parseSettingValue(current.value, String(formData.get("value") ?? ""));
  if (!value.ok) return { message: value.message };
  const { error } = await supabase.rpc("admin_set_setting", { p_key: key, p_value: value.value });
  if (error) return { message: adminErrorMessage(error.message) };
  refreshAdmin();
  return { ok: true, message: "Saved." };
}
