/**
 * The test engine against the real Supabase project and the real question
 * bank (keys from .env.local). A throwaway student starts the seeded full mock
 * through the public API, exactly as the website does. Deleted afterwards.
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
let student: SupabaseClient;
let other: SupabaseClient;
const users: string[] = [];
let attemptId = "";

async function makeStudent(label: string) {
  const email = `engine-test-${run}-${label}@example.com`;
  const { data, error } = await server.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  users.push(data.user.id);
  const client = createClient(url, anonKey, opts);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return client;
}

describe.skipIf(!configured)("Test engine (live project)", () => {
  beforeAll(async () => {
    server = createClient(url, serviceKey, opts);
    student = await makeStudent("a");
    other = await makeStudent("b");
  });

  afterAll(async () => {
    for (const id of users) await server.auth.admin.deleteUser(id); // cascades to attempts and stats
  });

  it("starts the full mock with 100 / 60 / 40 questions and a sensible difficulty mix", async () => {
    const { data: t } = await student.from("test_templates").select("id").eq("slug", "net-engineering-full-mock").single();
    const { data: id, error } = await student.rpc("start_attempt", { p_template_id: t!.id });
    expect(error).toBeNull();
    attemptId = id as string;

    const { data: a } = await student.rpc("get_attempt", { p_attempt_id: attemptId });
    expect(a.sections.map((s: { name: string; count: number }) => [s.name, s.count])).toEqual([
      ["Mathematics", 100], ["Physics", 60], ["English", 40],
    ]);
    expect(a.questions).toHaveLength(200);
    const minutes = (new Date(a.ends_at).getTime() - new Date(a.started_at).getTime()) / 60000;
    expect(minutes).toBe(180);

    // difficulty spread (read with the server key; students cannot see difficulty here)
    const { data: rows } = await server
      .from("attempt_questions")
      .select("section_index, questions(difficulty, topic_id)")
      .eq("attempt_id", attemptId);
    const math = (rows ?? []).filter((r) => r.section_index === 0);
    const count = (d: string) =>
      math.filter((r) => (r.questions as unknown as { difficulty: string }).difficulty === d).length;
    console.log(`Mathematics mix: easy ${count("easy")}, medium ${count("medium")}, hard ${count("hard")}`);
    expect(count("hard")).toBeGreaterThanOrEqual(4);
    expect(count("hard")).toBeLessThanOrEqual(16);
    expect(count("easy")).toBeGreaterThanOrEqual(30);
    expect(count("medium")).toBeGreaterThanOrEqual(40);
    const topics = new Set(math.map((r) => (r.questions as unknown as { topic_id: string }).topic_id));
    expect(topics.size).toBeGreaterThanOrEqual(10); // spread over the syllabus, not one topic
  });

  it("sends no answers or solutions, and another student cannot open it", async () => {
    const res = await fetch(`${url}/rest/v1/rpc/get_attempt`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${(await student.auth.getSession()).data.session!.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_attempt_id: attemptId }),
    });
    const body = await res.text();
    expect(res.status).toBe(200);
    // no answer fields anywhere in the response (question text itself may say "solution")
    expect(body).not.toMatch(/"(correct_option|correct|solution|answer)"\s*:/);

    const stolen = await other.rpc("get_attempt", { p_attempt_id: attemptId });
    expect(stolen.error?.message).toMatch(/attempt_not_found/);
    const write = await other.rpc("save_responses", { p_attempt_id: attemptId, p_items: [{ position: 0, selected: 1 }] });
    expect(write.error?.message).toMatch(/attempt_not_found/);
  });

  it("internal functions cannot be called from outside", async () => {
    const grade = await student.rpc("_grade_attempt", { p_attempt_id: attemptId, p_status: "submitted" });
    expect(grade.error).not.toBeNull();
    const expire = await student.rpc("expire_overdue_attempts");
    expect(expire.error).not.toBeNull();
  });

  it("saves, submits and grades", async () => {
    const save = await student.rpc("save_responses", {
      p_attempt_id: attemptId,
      p_items: [{ position: 0, selected: 2, marked: false, time: 12 }, { position: 1, selected: null, marked: true, time: 3 }],
    });
    expect(save.data).toEqual({ ok: true });
    const { data: status } = await student.rpc("submit_attempt", { p_attempt_id: attemptId });
    expect(status).toBe("submitted");
    const { data: row } = await student.from("attempts").select("status, max_score, result_summary").eq("id", attemptId).single();
    expect(row!.status).toBe("submitted");
    expect(Number(row!.max_score)).toBe(200);
    expect(row!.result_summary.total).toBe(200);
    expect(row!.result_summary.unanswered).toBe(199);
  });
});

describe.runIf(!configured)("Test engine (live project)", () => {
  it.skip("skipped: fill in .env.local to run this test against your Supabase project", () => {});
});
