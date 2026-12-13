/**
 * Security test against the real Supabase project (keys from .env.local).
 * Creates two throwaway students, gives student A an attempt, and checks
 * through the public API (exactly what a browser could do) that student B
 * cannot read or change any of it, and that nobody can read answer keys.
 * All test data is deleted afterwards.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const configured = url.startsWith("https://") && !url.includes("your-project-ref") && serviceKey.length > 20;

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const run = randomUUID().slice(0, 8);
const password = randomBytes(18).toString("base64url");

let server: SupabaseClient;
let clientA: SupabaseClient;
let clientB: SupabaseClient;
let anon: SupabaseClient;
let userA = "";
let userB = "";
let attemptA = "";
let questionId = "";
let topicId = "";

async function makeStudent(label: string) {
  const email = `rls-test-${run}-${label}@example.com`;
  const { data, error } = await server.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const client = createClient(url, anonKey, opts);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, client };
}

describe.skipIf(!configured)("Supabase RLS (live project)", () => {
  beforeAll(async () => {
    server = createClient(url, serviceKey, opts);
    anon = createClient(url, anonKey, opts);
    ({ id: userA, client: clientA } = await makeStudent("a"));
    ({ id: userB, client: clientB } = await makeStudent("b"));

    const { data: subject } = await server.from("subjects").select("id").eq("slug", "mathematics").single();
    const { data: topic, error: tErr } = await server
      .from("topics")
      .insert({ subject_id: subject!.id, name: `RLS test topic ${run}` })
      .select("id")
      .single();
    if (tErr) throw tErr;
    topicId = topic.id;
    const { data: q, error: qErr } = await server
      .from("questions")
      .insert({
        external_id: `TEST-RLS-${run.toUpperCase()}`,
        subject_id: subject!.id,
        topic_id: topicId,
        difficulty: "easy",
        question_text: "Test question",
        options: ["1", "2", "3", "4"],
        is_active: false,
      })
      .select("id")
      .single();
    if (qErr) throw qErr;
    questionId = q.id;
    await server.from("question_keys").insert({ question_id: questionId, correct_option: 1, solution: "secret" });

    const { data: att, error: aErr } = await server
      .from("attempts")
      .insert({ user_id: userA, template_snapshot: {}, ends_at: new Date(Date.now() + 3600_000).toISOString() })
      .select("id")
      .single();
    if (aErr) throw aErr;
    attemptA = att.id;
    await server.from("attempt_questions").insert({ attempt_id: attemptA, question_id: questionId, position: 0, option_order: [0, 1, 2, 3] });
    await server.from("responses").insert({ attempt_id: attemptA, question_id: questionId, selected_option: 1 });
  });

  afterAll(async () => {
    if (!server) return;
    if (userA) await server.auth.admin.deleteUser(userA); // cascades to profile, attempts, responses
    if (userB) await server.auth.admin.deleteUser(userB);
    if (questionId) await server.from("questions").delete().eq("id", questionId);
    if (topicId) await server.from("topics").delete().eq("id", topicId);
  });

  it("A can read their own attempt, questions and responses", async () => {
    expect((await clientA.from("attempts").select("id")).data).toHaveLength(1);
    expect((await clientA.from("attempt_questions").select("question_id")).data).toHaveLength(1);
    expect((await clientA.from("responses").select("question_id")).data).toHaveLength(1);
    expect((await clientA.from("questions").select("id").eq("id", questionId)).data).toHaveLength(1);
  });

  it("B cannot read A's profile, attempt, questions or responses", async () => {
    expect((await clientB.from("profiles").select("id")).data).toEqual([{ id: userB }]);
    expect((await clientB.from("attempts").select("id").eq("id", attemptA)).data).toEqual([]);
    expect((await clientB.from("attempt_questions").select("question_id")).data).toEqual([]);
    expect((await clientB.from("responses").select("question_id")).data).toEqual([]);
    expect((await clientB.from("questions").select("id").eq("id", questionId)).data).toEqual([]);
  });

  it("B cannot change or delete A's data", async () => {
    await clientB.from("profiles").update({ full_name: "hacked" }).eq("id", userA);
    const upd = await clientB.from("attempts").update({ score: 999 }).eq("id", attemptA);
    expect(upd.error).not.toBeNull();
    const del = await clientB.from("attempts").delete().eq("id", attemptA);
    expect(del.error).not.toBeNull();
    const ins = await clientB.from("responses").insert({ attempt_id: attemptA, question_id: questionId, selected_option: 0 });
    expect(ins.error).not.toBeNull();

    const { data: profile } = await server.from("profiles").select("full_name").eq("id", userA).single();
    expect(profile!.full_name).not.toBe("hacked");
    const { data: attempt } = await server.from("attempts").select("score").eq("id", attemptA).single();
    expect(attempt!.score).toBeNull();
  });

  it("no student can read answer keys, even for their own attempt", async () => {
    expect((await clientA.from("question_keys").select("*")).data ?? []).toEqual([]);
    expect((await clientB.from("question_keys").select("*")).data ?? []).toEqual([]);
  });

  it("a student cannot browse the question bank or run the importer", async () => {
    const { data } = await clientA.from("questions").select("id").neq("id", questionId).limit(5);
    expect(data ?? []).toEqual([]);
    const rpc = await clientA.rpc("import_question_batch", { p_subject_id: randomUUID(), p_questions: [] });
    expect(rpc.error).not.toBeNull();
    const weights = await anon.rpc("set_topic_weights", { p_subject_id: randomUUID(), p_weights: {} });
    expect(weights.error).not.toBeNull();
  });

  it("a student cannot promote themselves to admin", async () => {
    await clientA.from("profiles").update({ role: "admin" }).eq("id", userA);
    const { data } = await server.from("profiles").select("role").eq("id", userA).single();
    expect(data!.role).toBe("student");
  });

  it("logged-out visitors cannot read private tables", async () => {
    for (const table of ["profiles", "attempts", "responses", "questions", "question_keys"]) {
      const { data } = await anon.from(table).select("*").limit(1);
      expect(data ?? []).toEqual([]);
    }
  });
});

describe.runIf(!configured)("Supabase RLS (live project)", () => {
  it.skip("skipped: fill in .env.local to run this test against your Supabase project", () => {});
});
