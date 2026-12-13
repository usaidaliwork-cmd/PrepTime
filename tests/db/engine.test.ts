/**
 * Tests for the test engine (migration 5): starting, saving, grading,
 * time limits, and that answers never reach the student during a test.
 */
import type { Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser, type Db } from "./harness";

let db: Db;
let studentA: string;
let studentB: string;
let unverified: string;
let templateId: string;
let physicsOnlyId: string;
let mathId: string;
let topicAlg: string;
let topicGeo: string;
let topicEng: string;

type AttemptQuestion = {
  position: number;
  section_index: number;
  text: string;
  options: string[];
  selected: number | null;
  marked: boolean;
  time_spent: number;
  visited: boolean;
};
type AttemptData = {
  id: string;
  status: string;
  name: string;
  code: string;
  started_at: string;
  ends_at: string;
  sections: { index: number; name: string; count: number }[];
  questions: AttemptQuestion[];
};

/** Add `n` questions to a topic. The correct option is always the one whose text starts with "right". */
async function addQuestions(subjectSlug: string, topicId: string, prefix: string, counts: Record<string, number>) {
  let i = 0;
  for (const [difficulty, n] of Object.entries(counts)) {
    for (let k = 0; k < n; k++) {
      i++;
      const ext = `${prefix}-${1000 + i}`;
      await db.query(
        `with q as (
           insert into public.questions (external_id, subject_id, topic_id, subtopic, difficulty, question_text, options)
           select $1, s.id, $2, $3, $4::public.difficulty, $5, $6::jsonb
           from public.subjects s where s.slug = $7
           returning id)
         insert into public.question_keys (question_id, correct_option, solution)
         select id, 0, 'SECRET SOLUTION' from q`,
        [ext, topicId, `sub ${i % 3}`, difficulty, `Question ${ext}`,
         JSON.stringify([`right ${ext}`, `wrong1 ${ext}`, `wrong2 ${ext}`, `wrong3 ${ext}`]), subjectSlug],
      );
    }
  }
}

async function addTopic(subjectSlug: string, name: string, weight: number): Promise<string> {
  const r = await db.query<{ id: string }>(
    `insert into public.topics (subject_id, name, default_weight)
     select id, $2, $3 from public.subjects where slug = $1 returning id`,
    [subjectSlug, name, weight],
  );
  return r.rows[0].id;
}

async function getAttempt(tx: Transaction, id: string): Promise<AttemptData> {
  const r = await tx.query<{ a: AttemptData }>("select public.get_attempt($1) as a", [id]);
  return r.rows[0].a;
}

async function start(tx: Transaction, template = templateId): Promise<string> {
  const r = await tx.query<{ id: string }>("select public.start_attempt($1) as id", [template]);
  return r.rows[0].id;
}

async function save(tx: Transaction, attemptId: string, items: unknown[]) {
  const r = await tx.query<{ r: { ok: boolean; closed?: boolean } }>(
    "select public.save_responses($1, $2) as r",
    [attemptId, JSON.stringify(items)],
  );
  return r.rows[0].r;
}

/**
 * Run something that should fail, inside a savepoint so the surrounding test
 * transaction keeps working. Returns the error message.
 */
async function fails(tx: Transaction, fn: () => Promise<unknown>): Promise<string> {
  await tx.exec("savepoint expect_failure");
  try {
    await fn();
  } catch (e) {
    await tx.exec("rollback to savepoint expect_failure");
    return (e as Error).message;
  }
  await tx.exec("release savepoint expect_failure");
  return "(no error)";
}

/** Display index of the right answer, found from the option text. */
const rightIndex = (q: AttemptQuestion) => q.options.findIndex((o) => o.startsWith("right"));
const wrongIndex = (q: AttemptQuestion) => q.options.findIndex((o) => !o.startsWith("right"));

beforeAll(async () => {
  db = await createTestDb();
  studentA = await createUser(db, "a@example.com");
  studentB = await createUser(db, "b@example.com");
  unverified = await createUser(db, "u@example.com", {}, { verified: false });

  topicAlg = await addTopic("mathematics", "Algebra", 60);
  topicGeo = await addTopic("mathematics", "Geometry", 40);
  const topicPhy = await addTopic("physics", "Mechanics", 100);
  topicEng = await addTopic("english", "Grammar", 100);
  await addQuestions("mathematics", topicAlg, "MATH-AL", { easy: 12, medium: 15, hard: 3 });
  await addQuestions("mathematics", topicGeo, "MATH-GE", { easy: 12, medium: 15, hard: 3 });
  await addQuestions("physics", topicPhy, "PHY-ME", { easy: 8, medium: 10, hard: 2 });
  await addQuestions("english", topicEng, "ENG-GR", { easy: 6, medium: 8, hard: 1 });

  mathId = (await db.query<{ id: string }>("select id from public.subjects where slug='mathematics'")).rows[0].id;

  const mix = { easy: 0.4, medium: 0.5, hard: 0.1 };
  const t = await db.query<{ id: string }>(
    `insert into public.test_templates (exam_id, slug, code, name, type, duration_minutes, sections, marking_scheme, is_published, is_free)
     select id, 'tiny-mock', 'TINY-01', 'Tiny Mock', 'full_mock', 30, $1::jsonb,
            '{"correct": 1, "wrong": -0.25, "unanswered": 0}', true, true
     from public.exams where slug = 'net-engineering' returning id`,
    [JSON.stringify([
      { subject: "mathematics", count: 10, topic_distribution: null, topics: null, difficulty_mix: mix },
      { subject: "physics", count: 5, topic_distribution: null, topics: null, difficulty_mix: mix },
      { subject: "english", count: 5, topic_distribution: null, topics: null, difficulty_mix: mix },
    ])],
  );
  templateId = t.rows[0].id;
  const p = await db.query<{ id: string }>(
    `insert into public.test_templates (exam_id, slug, code, name, type, duration_minutes, sections, is_published, is_free)
     select id, 'phy-10', 'PHY-10', 'Physics 10', 'subject', 9, $1::jsonb, true, true
     from public.exams where slug = 'net-engineering' returning id`,
    [JSON.stringify([{ subject: "physics", count: 10, difficulty_mix: mix }])],
  );
  physicsOnlyId = p.rows[0].id;
});
afterAll(async () => db?.close());

describe("starting a test", () => {
  it("needs a logged-in student with a verified email", async () => {
    await expect(asUser(db, null, (tx) => start(tx))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, unverified, (tx) => start(tx))).rejects.toThrow(/email_not_verified/);
  });

  it("picks the right number of questions per section, by topic weight, without repeats", async () => {
    await asUser(db, studentA, async (tx) => {
      const id = await start(tx);
      const a = await getAttempt(tx, id);
      expect(a.status).toBe("in_progress");
      expect(a.code).toBe("TINY-01");
      expect(a.sections.map((s) => [s.name, s.count])).toEqual([
        ["Mathematics", 10], ["Physics", 5], ["English", 5],
      ]);
      expect(a.questions).toHaveLength(20);
      expect(a.questions.map((q) => q.position)).toEqual([...Array(20).keys()]);
      expect(new Set(a.questions.map((q) => q.text)).size).toBe(20);
      const math = a.questions.filter((q) => q.section_index === 0);
      expect(math.filter((q) => q.text.includes("MATH-AL"))).toHaveLength(6); // 60%
      expect(math.filter((q) => q.text.includes("MATH-GE"))).toHaveLength(4); // 40%
      const ms = new Date(a.ends_at).getTime() - new Date(a.started_at).getTime();
      expect(ms).toBe(30 * 60 * 1000);
    });
  });

  it("shuffles option order per question and stores it, so a refresh shows the same screen", async () => {
    await asUser(db, studentA, async (tx) => {
      const id = await start(tx);
      const orders = await tx.query<{ option_order: number[] }>(
        "select option_order from public.attempt_questions where attempt_id = $1", [id]);
      for (const { option_order } of orders.rows) expect([...option_order].sort()).toEqual([0, 1, 2, 3]);
      expect(new Set(orders.rows.map((r) => r.option_order.join())).size).toBeGreaterThan(1);
      const first = await getAttempt(tx, id);
      const again = await getAttempt(tx, id);
      expect(again.questions).toEqual(first.questions);
    });
  });

  it("resumes an unfinished attempt instead of starting a new one", async () => {
    await asUser(db, studentA, async (tx) => {
      expect(await start(tx)).toBe(await start(tx));
    });
  });

  it("refuses unpublished tests and paid tests without access", async () => {
    await db.query("update public.test_templates set is_published = false where id = $1", [physicsOnlyId]);
    await expect(asUser(db, studentA, (tx) => start(tx, physicsOnlyId))).rejects.toThrow(/template_not_available/);
    await db.query(
      "insert into public.products (slug, name) values ('premium', 'Premium') on conflict do nothing");
    await db.query(
      "update public.test_templates set is_published = true, is_free = false, required_product = 'premium' where id = $1",
      [physicsOnlyId]);
    await expect(asUser(db, studentA, (tx) => start(tx, physicsOnlyId))).rejects.toThrow(/template_not_available/);
    await db.query("insert into public.entitlements (user_id, product_slug) values ($1, 'premium')", [studentA]);
    await expect(asUser(db, studentA, (tx) => start(tx, physicsOnlyId))).resolves.toBeTruthy();
    await db.query("delete from public.entitlements");
    await db.query("update public.test_templates set is_free = true, required_product = null where id = $1", [physicsOnlyId]);
  });

  it("prefers questions the student has not seen recently", async () => {
    await asUser(db, studentA, async (tx) => {
      const first = await getAttempt(tx, await start(tx, physicsOnlyId));
      await tx.query("select public.submit_attempt($1)", [first.id]);
      const second = await getAttempt(tx, await start(tx, physicsOnlyId));
      const seen = new Set(first.questions.map((q) => q.text));
      expect(second.questions.filter((q) => seen.has(q.text))).toHaveLength(0); // 20 in the bank, 10 per test
    });
  });

  it("limits how many tests can be open at once", async () => {
    await asUser(db, studentA, async (tx) => {
      for (let i = 0; i < 10; i++) {
        await tx.query("select public.start_practice($1, null, 5, 'mixed')", [mathId]);
      }
      expect(await fails(tx, () => tx.query("select public.start_practice($1, null, 5, 'mixed')", [mathId]))).toMatch(/too_many_open_attempts/);
    });
  });
});

describe("topic practice", () => {
  it("uses only the chosen topics and falls back when there are too few hard questions", async () => {
    await asUser(db, studentA, async (tx) => {
      const r = await tx.query<{ id: string }>(
        "select public.start_practice($1, $2, 6, 'hard') as id", [mathId, [topicGeo]]);
      const a = await getAttempt(tx, r.rows[0].id);
      expect(a.questions).toHaveLength(6); // only 3 hard Geometry questions exist
      expect(a.questions.every((q) => q.text.includes("MATH-GE"))).toBe(true);
      expect(a.code).toBe("PRACTICE");
      const hard = await tx.query<{ n: number }>(
        `select count(*)::int as n from public.attempt_questions aq join public.questions q on q.id = aq.question_id
         where aq.attempt_id = $1 and q.difficulty = 'hard'`, [a.id]);
      expect(hard.rows[0].n).toBe(3);
      const ms = new Date(a.ends_at).getTime() - new Date(a.started_at).getTime();
      expect(ms).toBe(6 * 60 * 1000); // ceil(6 × 54 s) = 6 minutes
    });
  });

  it("rejects bad input", async () => {
    await asUser(db, studentA, async (tx) => {
      expect(await fails(tx, () => tx.query("select public.start_practice($1, null, 4, 'mixed')", [mathId]))).toMatch(/invalid_input/);
      expect(await fails(tx, () => tx.query("select public.start_practice($1, null, 51, 'mixed')", [mathId]))).toMatch(/invalid_input/);
      expect(await fails(tx, () => tx.query("select public.start_practice($1, null, 10, 'impossible')", [mathId]))).toMatch(/invalid_input/);
      // an English topic is not a Mathematics topic
      expect(await fails(tx, () => tx.query("select public.start_practice($1, $2, 10, 'mixed')", [mathId, [topicEng]]))).toMatch(/invalid_input/);
    });
  });
});

describe("during a test", () => {
  it("never sends correct answers or solutions to the browser", async () => {
    await asUser(db, studentA, async (tx) => {
      const a = await getAttempt(tx, await start(tx));
      const json = JSON.stringify(a);
      expect(json).not.toContain("SECRET SOLUTION");
      expect(json).not.toMatch(/correct/i);
      // and the student still cannot read the answer keys directly
      const keys = await tx.query("select * from public.question_keys");
      expect(keys.rows).toHaveLength(0);
    });
  });

  it("saves answers by on-screen position and maps them back to the real option", async () => {
    await asUser(db, studentA, async (tx) => {
      const a = await getAttempt(tx, await start(tx));
      const q0 = a.questions[0];
      const q1 = a.questions[1];
      expect(await save(tx, a.id, [
        { position: 0, selected: rightIndex(q0), marked: false, time: 20 },
        { position: 1, selected: wrongIndex(q1), marked: true, time: 5 },
      ])).toEqual({ ok: true });
      const after = await getAttempt(tx, a.id);
      expect(after.questions[0]).toMatchObject({ selected: rightIndex(q0), visited: true, time_spent: 20 });
      expect(after.questions[1]).toMatchObject({ selected: wrongIndex(q1), marked: true });
      expect(after.questions[2]).toMatchObject({ selected: null, visited: false });
      // stored as the original option index (0 = right in this test data)
      const stored = await tx.query<{ selected_option: number }>(
        `select r.selected_option from public.responses r join public.attempt_questions aq
           on aq.attempt_id = r.attempt_id and aq.question_id = r.question_id
         where r.attempt_id = $1 and aq.position = 0`, [a.id]);
      expect(stored.rows[0].selected_option).toBe(0);
    });
  });

  it("is safe to retry, clears answers, never lowers time and caps it at the test length", async () => {
    await asUser(db, studentA, async (tx) => {
      const a = await getAttempt(tx, await start(tx));
      await save(tx, a.id, [{ position: 3, selected: 1, time: 40 }]);
      await save(tx, a.id, [{ position: 3, selected: 1, time: 40 }]);
      await save(tx, a.id, [{ position: 3, selected: null, time: 10 }]);
      let q = (await getAttempt(tx, a.id)).questions[3];
      expect(q).toMatchObject({ selected: null, time_spent: 40 });
      await save(tx, a.id, [{ position: 3, selected: 2, time: 999999 }]);
      q = (await getAttempt(tx, a.id)).questions[3];
      expect(q.time_spent).toBe(30 * 60);
      // duplicate positions in one batch: the last one wins
      await save(tx, a.id, [{ position: 4, selected: 0 }, { position: 4, selected: 3 }]);
      expect((await getAttempt(tx, a.id)).questions[4].selected).toBe(3);
    });
  });

  it("rejects malformed answers", async () => {
    await asUser(db, studentA, async (tx) => {
      const id = await start(tx);
      for (const bad of [
        [{ position: 0, selected: 4 }],
        [{ position: 0, selected: -1 }],
        [{ position: 0, selected: "1" }],
        [{ position: 0, selected: 1.5 }],
        [{ selected: 1 }],
        [{ position: 0, marked: "yes" }],
        ["nope"],
      ]) {
        expect(await fails(tx, () => save(tx, id, bad))).toMatch(/invalid_input/);
      }
      expect(await fails(tx, () => tx.query("select public.save_responses($1, '{}'::jsonb)", [id]))).toMatch(/invalid_input/);
    });
  });

  it("student B cannot read, answer or submit student A's attempt", async () => {
    const aId = await (async () => {
      // create an attempt for A that stays (not rolled back)
      await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: studentA })]);
      const r = await db.query<{ id: string }>("select public.start_attempt($1) as id", [templateId]);
      await db.query("select set_config('request.jwt.claims', '', false)");
      return r.rows[0].id;
    })();
    await asUser(db, studentB, async (tx) => {
      expect(await fails(tx, () => getAttempt(tx, aId))).toMatch(/attempt_not_found/);
      expect(await fails(tx, () => save(tx, aId, [{ position: 0, selected: 1 }]))).toMatch(/attempt_not_found/);
      expect(await fails(tx, () => tx.query("select public.submit_attempt($1)", [aId]))).toMatch(/attempt_not_found/);
      const rows = await tx.query("select * from public.attempt_questions where attempt_id = $1", [aId]);
      expect(rows.rows).toHaveLength(0);
    });
    await db.query("delete from public.attempts where id = $1", [aId]);
  });

  it("students cannot write responses or call the internal functions directly", async () => {
    await asUser(db, studentA, async (tx) => {
      const id = await start(tx);
      expect(await fails(tx, () => tx.query(
        "update public.attempts set status = 'submitted', score = 999 where id = $1", [id]))).toMatch(/permission denied/);
      expect(await fails(tx, () => tx.query(
        "insert into public.responses (attempt_id, question_id, selected_option) select attempt_id, question_id, 0 from public.attempt_questions where attempt_id = $1 limit 1",
        [id]))).toMatch(/permission denied/);
      expect(await fails(tx, () => tx.query("select public._grade_attempt($1, 'submitted')", [id]))).toMatch(/permission denied/);
      expect(await fails(tx, () => tx.query("select public._create_attempt($1, null, '{}')", [studentA]))).toMatch(/permission denied/);
      expect(await fails(tx, () => tx.query("select public.expire_overdue_attempts()"))).toMatch(/permission denied/);
    });
  });
});

describe("finishing a test", () => {
  it("grades on the server with the template's marking scheme and stores the result once", async () => {
    await asUser(db, studentA, async (tx) => {
      const a = await getAttempt(tx, await start(tx));
      // 3 right, 2 wrong, 15 unanswered
      await save(tx, a.id, [
        ...a.questions.slice(0, 3).map((q) => ({ position: q.position, selected: rightIndex(q), time: 30 })),
        ...a.questions.slice(3, 5).map((q) => ({ position: q.position, selected: wrongIndex(q), time: 5 })),
      ]);
      const status = await tx.query<{ s: string }>("select public.submit_attempt($1) as s", [a.id]);
      expect(status.rows[0].s).toBe("submitted");

      const row = await tx.query<{ score: string; max_score: string; result_summary: Record<string, unknown> }>(
        "select score, max_score, result_summary from public.attempts where id = $1", [a.id]);
      const r = row.rows[0];
      expect(Number(r.score)).toBe(2.5); // 3 × 1 + 2 × −0.25
      expect(Number(r.max_score)).toBe(20);
      expect(r.result_summary).toMatchObject({
        total: 20, correct: 3, wrong: 2, unanswered: 15, percentage: 12.5, time_spent_seconds: 100,
      });
      expect(r.result_summary.too_fast_wrong).toEqual([3, 4]);
      const sections = r.result_summary.sections as { name: string; total: number }[];
      expect(sections.map((s) => [s.name, s.total])).toEqual([["Mathematics", 10], ["Physics", 5], ["English", 5]]);

      // a second submit changes nothing; saving is closed; questions are no longer sent
      await tx.query("select public.submit_attempt($1)", [a.id]);
      expect(await save(tx, a.id, [{ position: 0, selected: 0 }])).toEqual({ ok: false, closed: true });
      expect((await getAttempt(tx, a.id)).questions).toEqual([]);

      // topic stats: only answered questions count
      const stats = await tx.query<{ attempted: number; correct: number }>(
        "select sum(attempted)::int as attempted, sum(correct)::int as correct from public.user_topic_stats where subtopic = ''");
      expect(stats.rows[0]).toEqual({ attempted: 5, correct: 3 });
    });
  });

  it("closes attempts whose time is up and rejects late answers", async () => {
    await asUser(db, studentA, async (tx) => {
      const a = await getAttempt(tx, await start(tx));
      await save(tx, a.id, [{ position: 0, selected: rightIndex(a.questions[0]), time: 10 }]);
      // move the attempt into the past (as the database owner)
      await tx.exec("reset role");
      await tx.query(
        "update public.attempts set started_at = now() - interval '2 hours', ends_at = now() - interval '1 hour' where id = $1",
        [a.id]);
      await tx.exec("set local role authenticated");

      expect(await save(tx, a.id, [{ position: 1, selected: 0 }])).toEqual({ ok: false, closed: true });
      const after = await getAttempt(tx, a.id);
      expect(after.status).toBe("expired");
      const row = await tx.query<{ score: string }>("select score from public.attempts where id = $1", [a.id]);
      expect(Number(row.rows[0].score)).toBe(1); // the answer saved in time still counts
    });
  });

  it("a student's list pages close only their own overdue tests", async () => {
    await asUser(db, studentA, async (tx) => {
      const become = async (user: string | null) => {
        await tx.exec("reset role");
        if (!user) return; // database owner
        await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: user, role: "authenticated" })]);
        await tx.exec("set local role authenticated");
      };
      // A and B each have a test whose time ran out while the tab was closed
      const idA = await start(tx);
      await become(studentB);
      const idB = await start(tx);
      await become(null);
      await tx.query(
        "update public.attempts set started_at = now() - interval '2 hours', ends_at = now() - interval '1 hour' where id = any($1)",
        [[idA, idB]]);

      await become(studentA);
      const r = await tx.query<{ n: number }>("select public.expire_my_overdue_attempts() as n");
      expect(r.rows[0].n).toBe(1);

      await become(null);
      const rows = await tx.query<{ id: string; status: string }>("select id, status from public.attempts where id = any($1)", [[idA, idB]]);
      const status = Object.fromEntries(rows.rows.map((x) => [x.id, x.status]));
      expect(status[idA]).toBe("expired");
      expect(status[idB]).toBe("in_progress"); // B's test is left for B (or the scheduled job)
    });
    await expect(asUser(db, null, (tx) => tx.query("select public.expire_my_overdue_attempts()"))).rejects.toThrow(/permission denied/);
  });
});

describe("the real templates", () => {
  it("all five seeded templates start once questions exist", async () => {
    await asUser(db, studentA, async (tx) => {
      const t = await tx.query<{ id: string; slug: string }>(
        "select id, slug from public.test_templates where slug <> all ('{tiny-mock,phy-10}')");
      expect(t.rows).toHaveLength(5);
      for (const { id } of t.rows) {
        const a = await getAttempt(tx, await start(tx, id));
        expect(a.questions.length).toBeGreaterThan(0); // small test bank: fewer than asked, but never empty
      }
    });
  });
});
