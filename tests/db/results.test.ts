/** Tests for review, percentile and focused practice (migration 6). */
import type { Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser, type Db } from "./harness";

let db: Db;
let alice: string;
let bob: string;
let templateId: string;
let topicId: string;

type ReviewQuestion = {
  position: number;
  options: string[];
  selected: number | null;
  correct: number;
  solution: string;
  topic: string;
  subtopic: string;
  external_id: string;
};

async function fails(tx: Transaction, fn: () => Promise<unknown>): Promise<string> {
  await tx.exec("savepoint f");
  try {
    await fn();
  } catch (e) {
    await tx.exec("rollback to savepoint f");
    return (e as Error).message;
  }
  await tx.exec("release savepoint f");
  return "(no error)";
}

const one = async <T>(tx: Transaction, sql: string, params: unknown[] = []) =>
  (await tx.query<{ r: T }>(sql, params)).rows[0].r;

const rightIndex = (options: string[]) => options.findIndex((o) => o.startsWith("right"));

/** Start the 4-question test, answer `rightCount` correctly and the rest wrong, submit. */
async function takeTest(tx: Transaction, rightCount: number): Promise<string> {
  const id = await one<string>(tx, "select public.start_attempt($1) as r", [templateId]);
  const a = await one<{ questions: { position: number; options: string[] }[] }>(tx, "select public.get_attempt($1) as r", [id]);
  const items = a.questions.map((q, i) => ({
    position: q.position,
    selected: i < rightCount ? rightIndex(q.options) : (rightIndex(q.options) + 1) % 4,
    marked: i === 0,
    time: 10,
  }));
  await tx.query("select public.save_responses($1, $2)", [id, JSON.stringify(items)]);
  await tx.query("select public.submit_attempt($1)", [id]);
  return id;
}

beforeAll(async () => {
  db = await createTestDb();
  alice = await createUser(db, "alice@example.com");
  bob = await createUser(db, "bob@example.com");
  topicId = (await db.query<{ id: string }>(
    "insert into public.topics (subject_id, name, default_weight) select id, 'Optics', 100 from public.subjects where slug='physics' returning id",
  )).rows[0].id;
  for (let i = 1; i <= 24; i++) {
    const ext = `PHY-OP-${1000 + i}`;
    await db.query(
      `with q as (
         insert into public.questions (external_id, subject_id, topic_id, subtopic, difficulty, question_text, options)
         select $1, s.id, $2, $3, 'medium', $4, $5::jsonb from public.subjects s where s.slug = 'physics' returning id)
       insert into public.question_keys (question_id, correct_option, solution) select id, 0, $6 from q`,
      [ext, topicId, i <= 12 ? "Lenses" : "Mirrors", `Q ${ext}`,
       JSON.stringify([`right ${ext}`, `w1 ${ext}`, `w2 ${ext}`, `w3 ${ext}`]), `Solution for ${ext}`],
    );
  }
  templateId = (await db.query<{ id: string }>(
    `insert into public.test_templates (exam_id, slug, code, name, type, duration_minutes, sections, is_published, is_free)
     select id, 'optics-4', 'OPT-04', 'Optics 4', 'subject', 5,
            '[{"subject":"physics","count":4,"difficulty_mix":{"medium":1}}]', true, true
     from public.exams limit 1 returning id`,
  )).rows[0].id;
});
afterAll(async () => db?.close());

describe("review", () => {
  it("is refused while the test is running, then shows answers and solutions", async () => {
    await asUser(db, alice, async (tx) => {
      const id = await one<string>(tx, "select public.start_attempt($1) as r", [templateId]);
      expect(await fails(tx, () => tx.query("select public.get_attempt_review($1)", [id]))).toMatch(/attempt_in_progress/);

      const a = await one<{ questions: { position: number; options: string[] }[] }>(tx, "select public.get_attempt($1) as r", [id]);
      const q0 = a.questions[0];
      await tx.query("select public.save_responses($1, $2)", [id, JSON.stringify([{ position: 0, selected: rightIndex(q0.options), marked: true, time: 7 }])]);
      await tx.query("select public.submit_attempt($1)", [id]);

      const review = await one<{ questions: ReviewQuestion[] }>(tx, "select public.get_attempt_review($1) as r", [id]);
      expect(review.questions).toHaveLength(4);
      const first = review.questions[0];
      // same on-screen order as during the test; "correct" points at the right option on screen
      expect(first.options).toEqual(q0.options);
      expect(first.options[first.correct]).toMatch(/^right/);
      expect(first.selected).toBe(first.correct);
      expect(first.solution).toBe(`Solution for ${first.external_id}`);
      expect(first).toMatchObject({ topic: "Optics", marked: true, time_spent: 7 });
      expect(review.questions[1].selected).toBeNull();
    });
  });

  it("nobody else can see a student's review", async () => {
    await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: alice })]);
    const id = (await db.query<{ id: string }>("select public.start_attempt($1) as id", [templateId])).rows[0].id;
    await db.query("select public.submit_attempt($1)", [id]);
    await db.query("select set_config('request.jwt.claims', '', false)");
    await asUser(db, bob, async (tx) => {
      expect(await fails(tx, () => tx.query("select public.get_attempt_review($1)", [id]))).toMatch(/attempt_not_found/);
      expect(await fails(tx, () => tx.query("select public.get_attempt_percentile($1)", [id]))).toMatch(/attempt_not_found/);
    });
    await expect(asUser(db, null, (tx) => tx.query("select public.get_attempt_review($1)", [id]))).rejects.toThrow(/permission denied/);
    await db.query("delete from public.attempts where id = $1", [id]);
  });
});

describe("percentile", () => {
  it("waits for enough students, then compares first attempts only", async () => {
    await db.query("update public.settings set value = '3' where key = 'percentile_min_attempts'");
    const carol = await createUser(db, "carol@example.com");
    // Bob scores 1/4 and Carol 3/4 (committed, so they stay for the comparison)
    for (const [user, right] of [[bob, 1], [carol, 3]] as const) {
      await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: user })]);
      await db.transaction(async (tx) => {
        await takeTest(tx, right);
      });
    }
    await db.query("select set_config('request.jwt.claims', '', false)");

    await asUser(db, alice, async (tx) => {
      const id = await takeTest(tx, 2); // 2/4: above Bob, below Carol
      const p = await one<{ percentile: number | null; compared: number }>(tx, "select public.get_attempt_percentile($1) as r", [id]);
      expect(p).toEqual({ percentile: 50, compared: 3, needed: 3 }); // 1 below + half of 1 equal (herself) of 3
      // a retake does not count as another student
      const again = await takeTest(tx, 4);
      const p2 = await one<{ percentile: number | null; compared: number }>(tx, "select public.get_attempt_percentile($1) as r", [again]);
      expect(p2.compared).toBe(3);
    });

    await db.query("update public.settings set value = '30' where key = 'percentile_min_attempts'");
    await asUser(db, alice, async (tx) => {
      const id = await takeTest(tx, 2);
      const p = await one<{ percentile: number | null }>(tx, "select public.get_attempt_percentile($1) as r", [id]);
      expect(p.percentile).toBeNull();
    });
  });
});

describe("focused practice", () => {
  it("favours unseen and previously wrong questions, then correct ones last", async () => {
    await asUser(db, alice, async (tx) => {
      // Alice sees 4 questions: 2 right, 2 wrong
      const first = await takeTest(tx, 2);
      const review = await one<{ questions: ReviewQuestion[] }>(tx, "select public.get_attempt_review($1) as r", [first]);
      const right = review.questions.filter((q) => q.selected === q.correct).map((q) => q.external_id);
      expect(right).toHaveLength(2);

      // 22 of 24 Optics questions are unseen or wrong, so 20 can avoid the 2 she got right
      const id = await one<string>(tx, "select public.start_focus_practice($1, null, 20) as r", [topicId]);
      const pick = await one<{ questions: { text: string }[] }>(tx, "select public.get_attempt($1) as r", [id]);
      expect(pick.questions).toHaveLength(20);
      const texts = pick.questions.map((q) => q.text);
      for (const ext of right) expect(texts).not.toContain(`Q ${ext}`);

      const row = await tx.query<{ name: string; minutes: number }>(
        "select template_snapshot->>'name' as name, extract(epoch from ends_at - started_at)::int / 60 as minutes from public.attempts where id = $1", [id]);
      expect(row.rows[0]).toEqual({ name: "Optics Practice", minutes: 18 }); // 20 × 54 s
      // the chosen ids are not kept in the stored snapshot
      const snap = await tx.query<{ has: boolean }>("select template_snapshot ? 'preset' as has from public.attempts where id = $1", [id]);
      expect(snap.rows[0].has).toBe(false);
    });
  });

  it("can focus on one subtopic, and checks its input", async () => {
    await asUser(db, alice, async (tx) => {
      const id = await one<string>(tx, "select public.start_focus_practice($1, 'Mirrors', 10) as r", [topicId]);
      const review = await tx.query<{ n: number }>(
        `select count(*)::int as n from public.attempt_questions aq join public.questions q on q.id = aq.question_id
         where aq.attempt_id = $1 and q.subtopic = 'Mirrors'`, [id]);
      expect(review.rows[0].n).toBe(10);
      expect(await fails(tx, () => tx.query("select public.start_focus_practice($1, null, 9)", [topicId]))).toMatch(/invalid_input/);
      expect(await fails(tx, () => tx.query("select public.start_focus_practice($1, null, 21)", [topicId]))).toMatch(/invalid_input/);
      expect(await fails(tx, () => tx.query("select public.start_focus_practice(gen_random_uuid(), null, 10)"))).toMatch(/invalid_input/);
      expect(await fails(tx, () => tx.query("select public.start_focus_practice($1, 'Nope', 10)", [topicId]))).toMatch(/no_questions/);
    });
  });
});
