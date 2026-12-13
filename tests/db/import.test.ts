/** Tests for the database import function (migration 4). */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { validateBank, type RawQuestion } from "../../src/features/admin/import/questions";
import { asUser, createTestDb, createUser, type Db } from "./harness";

let db: Db;
let mathId: string;

const raw = (over: Partial<RawQuestion> = {}): RawQuestion => ({
  id: "MATH-TR-1001",
  topic: "Trigonometry",
  subtopic: "Arc length",
  difficulty: "easy",
  question: "Q?",
  options: ["a", "b", "c", "d"],
  answer: "B",
  solution: "because",
  ...over,
});

async function runImport(items: RawQuestion[]) {
  const { questions } = validateBank(items, "MATH");
  const res = await db.query<{ r: { inserted: number; updated: number; unchanged: number; protected_admin_edits: string[] } }>(
    "select public.import_question_batch($1, $2) as r",
    [mathId, JSON.stringify(questions)],
  );
  return res.rows[0].r;
}

beforeAll(async () => {
  db = await createTestDb();
  mathId = (await db.query<{ id: string }>("select id from public.subjects where slug='mathematics'")).rows[0].id;
});
afterAll(async () => db?.close());

describe("import_question_batch", () => {
  it("inserts new questions, their keys and topics", async () => {
    const r = await runImport([raw(), raw({ id: "MATH-VC-1001", topic: "Vectors", answer: "D" })]);
    expect(r).toMatchObject({ inserted: 2, updated: 0, unchanged: 0 });
    const keys = await db.query<{ external_id: string; correct_option: number }>(
      `select q.external_id, k.correct_option from public.questions q join public.question_keys k on k.question_id = q.id order by 1`,
    );
    expect(keys.rows).toEqual([
      { external_id: "MATH-TR-1001", correct_option: 1 },
      { external_id: "MATH-VC-1001", correct_option: 3 },
    ]);
    const topics = await db.query<{ name: string }>("select name from public.topics order by name");
    expect(topics.rows.map((t) => t.name)).toEqual(["Trigonometry", "Vectors"]);
  });

  it("is safe to re-run: unchanged questions are skipped", async () => {
    const r = await runImport([raw(), raw({ id: "MATH-VC-1001", topic: "Vectors", answer: "D" })]);
    expect(r).toMatchObject({ inserted: 0, updated: 0, unchanged: 2 });
    const n = await db.query("select 1 from public.questions");
    expect(n.rows).toHaveLength(2);
  });

  it("a changed question becomes a new version; the old version is kept for past attempts", async () => {
    const r = await runImport([raw({ answer: "C", solution: "fixed key" })]);
    expect(r).toMatchObject({ inserted: 0, updated: 1 });
    const rows = await db.query<{ version: number; is_current: boolean; correct_option: number }>(
      `select q.version, q.is_current, k.correct_option from public.questions q
       join public.question_keys k on k.question_id = q.id where q.external_id = 'MATH-TR-1001' order by version`,
    );
    expect(rows.rows).toEqual([
      { version: 1, is_current: false, correct_option: 1 },
      { version: 2, is_current: true, correct_option: 2 },
    ]);
  });

  it("keeps an admin's deactivation when re-importing a changed question", async () => {
    await db.query("update public.questions set is_active = false where external_id = 'MATH-VC-1001'");
    await runImport([raw({ id: "MATH-VC-1001", topic: "Vectors", answer: "A" })]);
    const q = await db.query<{ is_active: boolean }>(
      "select is_active from public.questions where external_id = 'MATH-VC-1001' and is_current",
    );
    expect(q.rows[0].is_active).toBe(false);
  });

  it("never overwrites a question edited in the admin panel", async () => {
    await db.query("update public.questions set source = 'admin' where external_id = 'MATH-TR-1001' and is_current");
    const r = await runImport([raw({ question: "file text changed again" })]);
    expect(r).toMatchObject({ inserted: 0, updated: 0, protected_admin_edits: ["MATH-TR-1001"] });
  });

  it("rolls back the whole batch if one question is bad", async () => {
    const before = (await db.query("select 1 from public.questions")).rows.length;
    const { questions } = validateBank([raw({ id: "MATH-NEW-0001" })], "MATH");
    const bad = [...questions, { ...questions[0], external_id: "MATH-NEW-0002", difficulty: "nope" }];
    await expect(db.query("select public.import_question_batch($1, $2)", [mathId, JSON.stringify(bad)])).rejects.toThrow();
    expect((await db.query("select 1 from public.questions")).rows.length).toBe(before);
  });

  it("sets topic weights and reports names that match no topic", async () => {
    const r = await db.query<{ r: string[] }>("select public.set_topic_weights($1, $2) as r", [
      mathId,
      JSON.stringify({ Trigonometry: 70, vectors: 30, Calculus: 5 }),
    ]);
    expect(r.rows[0].r).toEqual(["Calculus"]);
    const w = await db.query<{ name: string; default_weight: string }>(
      "select name, default_weight from public.topics order by name",
    );
    expect(w.rows.map((x) => [x.name, Number(x.default_weight)])).toEqual([
      ["Trigonometry", 70],
      ["Vectors", 30],
    ]);
  });

  it("students and visitors cannot run the import functions", async () => {
    const student = await createUser(db, "s@example.com");
    for (const who of [student, null]) {
      await expect(
        asUser(db, who, (tx) => tx.query("select public.import_question_batch($1, '[]')", [mathId])),
      ).rejects.toThrow(/permission denied/);
      await expect(
        asUser(db, who, (tx) => tx.query("select public.set_topic_weights($1, '{}')", [mathId])),
      ).rejects.toThrow(/permission denied/);
    }
  });
});
