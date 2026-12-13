/**
 * Security test (PROJECT.md section 5): proves the database rules hold.
 * Main promise: student A cannot read or change student B's data, and no
 * student can read answer keys.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser, type Db } from "./harness";

let db: Db;
let studentA: string;
let studentB: string;
let admin: string;
let attemptA: string;
let questionInA: string;
let questionNotInAttempt: string;

const DENIED = /permission denied|row-level security|violates/i;

beforeAll(async () => {
  db = await createTestDb();
  studentA = await createUser(db, "a@example.com", { full_name: "Student A" });
  studentB = await createUser(db, "b@example.com", { full_name: "Student B" });
  admin = await createUser(db, "admin@example.com");
  await db.query("update public.profiles set role = 'admin' where id = $1", [admin]);

  // Fixture data, written as the database owner (like the server would).
  const subject = await db.query<{ id: string }>("select id from public.subjects where slug = 'mathematics'");
  const topic = await db.query<{ id: string }>(
    "insert into public.topics (subject_id, name) values ($1, 'Trigonometry') returning id",
    [subject.rows[0].id],
  );
  const insertQuestion = async (externalId: string) => {
    const q = await db.query<{ id: string }>(
      `insert into public.questions (external_id, subject_id, topic_id, subtopic, difficulty, question_text, options)
       values ($1, $2, $3, 'Basics', 'easy', 'What is 1+1?', '["1","2","3","4"]') returning id`,
      [externalId, subject.rows[0].id, topic.rows[0].id],
    );
    await db.query("insert into public.question_keys (question_id, correct_option, solution) values ($1, 1, 'It is 2.')", [
      q.rows[0].id,
    ]);
    return q.rows[0].id;
  };
  questionInA = await insertQuestion("MATH-TR-0001");
  questionNotInAttempt = await insertQuestion("MATH-TR-0002");

  const tpl = await db.query<{ id: string }>("select id from public.test_templates where slug = 'mathematics-test'");
  const attempt = await db.query<{ id: string }>(
    `insert into public.attempts (user_id, template_id, template_snapshot, ends_at)
     values ($1, $2, '{}', now() + interval '1 hour') returning id`,
    [studentA, tpl.rows[0].id],
  );
  attemptA = attempt.rows[0].id;
  await db.query(
    "insert into public.attempt_questions (attempt_id, question_id, position, option_order) values ($1, $2, 0, '{2,0,3,1}')",
    [attemptA, questionInA],
  );
  await db.query("insert into public.responses (attempt_id, question_id, selected_option) values ($1, $2, 1)", [
    attemptA,
    questionInA,
  ]);
  await db.query(
    "insert into public.user_topic_stats (user_id, topic_id, attempted, correct) values ($1, $2, 1, 1)",
    [studentA, topic.rows[0].id],
  );
});

afterAll(async () => {
  await db?.close();
});

const count = (rows: unknown[]) => rows.length;

describe("RLS is switched on", () => {
  it("every table in the public schema has row level security enabled", async () => {
    const res = await db.query<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    );
    expect(res.rows.map((r) => r.relname)).toEqual([]);
  });
});

describe("student A cannot see or change student B's data (and vice versa)", () => {
  it("each student reads only their own profile", async () => {
    const rows = await asUser(db, studentA, async (tx) => (await tx.query("select id from public.profiles")).rows);
    expect(rows).toEqual([{ id: studentA }]);
  });

  it("A sees their own attempt, question list, responses and stats", async () => {
    await asUser(db, studentA, async (tx) => {
      expect(count((await tx.query("select 1 from public.attempts")).rows)).toBe(1);
      expect(count((await tx.query("select 1 from public.attempt_questions")).rows)).toBe(1);
      expect(count((await tx.query("select 1 from public.responses")).rows)).toBe(1);
      expect(count((await tx.query("select 1 from public.user_topic_stats")).rows)).toBe(1);
    });
  });

  it("B sees none of A's attempts, attempt questions, responses or stats", async () => {
    await asUser(db, studentB, async (tx) => {
      expect(count((await tx.query("select 1 from public.attempts")).rows)).toBe(0);
      expect(count((await tx.query("select 1 from public.attempt_questions")).rows)).toBe(0);
      expect(count((await tx.query("select 1 from public.responses")).rows)).toBe(0);
      expect(count((await tx.query("select 1 from public.user_topic_stats")).rows)).toBe(0);
      expect(count((await tx.query("select 1 from public.attempts where id = $1", [attemptA])).rows)).toBe(0);
    });
  });

  it("B cannot change A's profile", async () => {
    const affected = await asUser(db, studentB, async (tx) => {
      const r = await tx.query("update public.profiles set full_name = 'hacked' where id = $1", [studentA]);
      return r.affectedRows;
    });
    expect(affected).toBe(0);
  });

  it("B cannot change, delete or add to A's attempt or responses", async () => {
    await expect(
      asUser(db, studentB, (tx) => tx.query("update public.attempts set score = 999 where id = $1", [attemptA])),
    ).rejects.toThrow(DENIED);
    await expect(
      asUser(db, studentB, (tx) => tx.query("delete from public.attempts where id = $1", [attemptA])),
    ).rejects.toThrow(DENIED);
    await expect(
      asUser(db, studentB, (tx) =>
        tx.query("update public.responses set selected_option = 0 where attempt_id = $1", [attemptA]),
      ),
    ).rejects.toThrow(DENIED);
    await expect(
      asUser(db, studentB, (tx) =>
        tx.query("insert into public.responses (attempt_id, question_id, selected_option) values ($1, $2, 0)", [
          attemptA,
          questionInA,
        ]),
      ),
    ).rejects.toThrow(DENIED);
  });

  it("even A cannot write their own attempt or answers directly (server code does that)", async () => {
    await expect(
      asUser(db, studentA, (tx) => tx.query("update public.attempts set score = 999 where id = $1", [attemptA])),
    ).rejects.toThrow(DENIED);
    await expect(
      asUser(db, studentA, (tx) =>
        tx.query(
          "insert into public.attempts (user_id, template_snapshot, ends_at) values ($1, '{}', now() + interval '9 hours')",
          [studentA],
        ),
      ),
    ).rejects.toThrow(DENIED);
  });
});

describe("answers and the question bank are protected", () => {
  it("students cannot read any answer key, even for questions in their own attempt", async () => {
    const rows = await asUser(db, studentA, async (tx) => (await tx.query("select * from public.question_keys")).rows);
    expect(rows).toEqual([]);
  });

  it("students read only questions that are in their own attempts", async () => {
    const aRows = await asUser(db, studentA, async (tx) => (await tx.query<{ id: string }>("select id from public.questions")).rows);
    expect(aRows.map((r) => r.id)).toEqual([questionInA]);
    expect(aRows.map((r) => r.id)).not.toContain(questionNotInAttempt);
    const bRows = await asUser(db, studentB, async (tx) => (await tx.query("select id from public.questions")).rows);
    expect(bRows).toEqual([]);
  });

  it("students cannot add or edit questions, keys, templates or settings", async () => {
    await expect(
      asUser(db, studentA, (tx) =>
        tx.query("update public.question_keys set correct_option = 0 where question_id = $1", [questionInA]),
      ).then((r) => (r.affectedRows === 0 ? Promise.reject(new Error("row-level security: 0 rows")) : r)),
    ).rejects.toThrow(DENIED);
    await expect(
      asUser(db, studentA, (tx) =>
        tx.query("insert into public.settings (key, value, is_public) values ('payments_enabled_x', 'true', true)"),
      ),
    ).rejects.toThrow(DENIED);
    await expect(asUser(db, studentA, (tx) => tx.query("update public.test_templates set duration_minutes = 1"))).rejects.toThrow(DENIED);
  });
});

describe("roles", () => {
  it("a student cannot make themselves admin", async () => {
    await expect(
      asUser(db, studentA, (tx) => tx.query("update public.profiles set role = 'admin' where id = $1", [studentA])),
    ).rejects.toThrow(DENIED);
  });

  it("a student can edit their own name", async () => {
    const affected = await asUser(db, studentA, async (tx) =>
      (await tx.query("update public.profiles set full_name = 'New Name' where id = $1", [studentA])).affectedRows,
    );
    expect(affected).toBe(1);
  });

  it("a student cannot set a profile photo path (photos are not built yet)", async () => {
    await expect(
      asUser(db, studentA, (tx) => tx.query("update public.profiles set avatar_path = 'x' where id = $1", [studentA])),
    ).rejects.toThrow(DENIED);
  });

  it("sign-up metadata cannot grant the admin role", async () => {
    const id = await createUser(db, "sneaky@example.com", { full_name: "Sneaky", role: "admin" });
    const res = await db.query<{ role: string }>("select role from public.profiles where id = $1", [id]);
    expect(res.rows[0].role).toBe("student");
  });

  it("an admin can read keys and all attempts, and changes questions only through the audited functions", async () => {
    await asUser(db, admin, async (tx) => {
      expect(count((await tx.query("select 1 from public.question_keys")).rows)).toBe(2);
      expect(count((await tx.query("select 1 from public.attempts")).rows)).toBe(1);
      const ext = (await tx.query<{ e: string }>("select external_id as e from public.questions where id = $1", [questionNotInAttempt])).rows[0].e;
      await tx.query("select public.admin_set_question_active($1, false)", [ext]);
      expect((await tx.query("select 1 from public.admin_audit_log where action = 'question.deactivate'")).rows).toHaveLength(1);
    });
  });

  it("an admin cannot write tables or the audit log directly (Phase 7)", async () => {
    await expect(asUser(db, admin, (tx) => tx.query("update public.questions set is_active = false where id = $1", [questionNotInAttempt]))).rejects.toThrow(DENIED);
    await expect(
      asUser(db, admin, (tx) => tx.query("insert into public.admin_audit_log (admin_id, action, target) values ($1, 'test', 'x')", [admin])),
    ).rejects.toThrow(DENIED);
  });

  it("the server's service role can read and write every table", async () => {
    await db.transaction(async (tx) => {
      await tx.exec("set local role service_role");
      expect((await tx.query("select 1 from public.question_keys")).rows).toHaveLength(2);
      expect((await tx.query("select 1 from public.attempts")).rows).toHaveLength(1);
      await tx.query("update public.responses set time_spent_seconds = 5 where attempt_id = $1", [attemptA]);
      await tx.query("insert into public.admin_audit_log (admin_id, action, target) values ($1, 'svc', 'x')", [admin]);
      await tx.rollback();
    });
  });

  it("admins can only write audit entries in their own name", async () => {
    await expect(
      asUser(db, admin, (tx) =>
        tx.query("insert into public.admin_audit_log (admin_id, action, target) values ($1, 'x', 'y')", [studentA]),
      ),
    ).rejects.toThrow(DENIED);
  });
});

describe("logged-out visitors", () => {
  it("can see published templates and public settings only", async () => {
    await asUser(db, null, async (tx) => {
      expect(count((await tx.query("select 1 from public.test_templates")).rows)).toBe(5);
      const settings = await tx.query<{ key: string }>("select key from public.settings");
      expect(settings.rows.map((r) => r.key)).not.toContain("answer_save_grace_seconds");
    });
  });

  it("cannot read profiles, attempts, questions or keys at all", async () => {
    for (const table of ["profiles", "attempts", "responses", "questions", "question_keys", "user_topic_stats"]) {
      await expect(asUser(db, null, (tx) => tx.query(`select 1 from public.${table}`))).rejects.toThrow(DENIED);
    }
  });

  it("unpublished templates are hidden from students", async () => {
    await db.query("update public.test_templates set is_published = false where slug = 'english-test'");
    const rows = await asUser(db, studentA, async (tx) => (await tx.query("select slug from public.test_templates")).rows);
    expect(rows).toHaveLength(4);
    await db.query("update public.test_templates set is_published = true where slug = 'english-test'");
  });
});
