/** Tests for the admin functions (migration 7). Every change is rolled back after each test. */
import type { Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser, type Db } from "./harness";

let db: Db;
let admin: string;
let student: string;
let physics: string;
let maths: string;
let optics: string;
let vectors: string;
let templateId: string;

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

const question = (topicId: string, extra: object = {}) => ({
  topic_id: topicId,
  subtopic: "Lenses",
  difficulty: "medium",
  style: "",
  question_text: "What is the focal length?",
  options: ["10 cm", "20 cm", "30 cm", "40 cm"],
  correct_option: 1,
  solution: "Use the lens formula.",
  has_latex: false,
  ...extra,
});

const auditCount = async (tx: Transaction, action: string) =>
  Number(await one<string>(tx, "select count(*)::text as r from public.admin_audit_log where action = $1", [action]));

beforeAll(async () => {
  db = await createTestDb();
  admin = await createUser(db, "admin@example.com");
  student = await createUser(db, "student@example.com");
  await db.query("update public.profiles set role = 'admin' where id = $1", [admin]);
  physics = (await db.query<{ id: string }>("select id from public.subjects where slug = 'physics'")).rows[0].id;
  maths = (await db.query<{ id: string }>("select id from public.subjects where slug = 'mathematics'")).rows[0].id;
  optics = (await db.query<{ id: string }>(
    "insert into public.topics (subject_id, name, default_weight) values ($1, 'Optics', 60) returning id", [physics],
  )).rows[0].id;
  vectors = (await db.query<{ id: string }>(
    "insert into public.topics (subject_id, name, default_weight) values ($1, 'Vectors', 40) returning id", [physics],
  )).rows[0].id;
  for (let i = 1; i <= 6; i++) {
    const ext = `PHY-VC-${1000 + i}`;
    await db.query(
      `with q as (
         insert into public.questions (external_id, subject_id, topic_id, subtopic, difficulty, question_text, options, content_hash)
         values ($1, $2, $3, $4, 'medium', $5, $6::jsonb, $7) returning id)
       insert into public.question_keys (question_id, correct_option, solution) select id, 0, '' from q`,
      [ext, physics, vectors, i <= 3 ? "geometry scaling" : "components", `Q ${ext}`,
       JSON.stringify([`right ${ext}`, `w1 ${ext}`, `w2 ${ext}`, `w3 ${ext}`]), `hash-${ext}`],
    );
  }
  templateId = (await db.query<{ id: string }>(
    `insert into public.test_templates (exam_id, slug, code, name, type, duration_minutes, sections, is_published, is_free)
     select id, 'physics-mini', 'PHY-M', 'Physics Mini', 'subject', 10,
            '[{"subject":"physics","count":4,"topics":["Vectors","Optics"],"topic_distribution":{"Vectors":3,"Optics":1},"difficulty_mix":{"medium":1}}]',
            true, true
     from public.exams limit 1 returning id`,
  )).rows[0].id;
});
afterAll(async () => db?.close());

describe("who can use the admin functions", () => {
  const calls: [string, unknown[]][] = [
    ["select public.admin_stats()", []],
    ["select public.admin_set_setting('signups_enabled', 'false'::jsonb)", []],
    ["select public.admin_set_question_active('PHY-VC-1001', false)", []],
    ["select public.admin_delete_template($1)", ["00000000-0000-0000-0000-000000000000"]],
  ];

  it("students are refused by every admin function", async () => {
    await asUser(db, student, async (tx) => {
      for (const [sql, params] of calls) expect(await fails(tx, () => tx.query(sql, params))).toMatch(/not_admin/);
      expect(await fails(tx, () => tx.query("select public.admin_save_question(null, $1)", [JSON.stringify(question(optics, { subject_id: physics }))]))).toMatch(/not_admin/);
    });
  });

  it("logged-out visitors cannot even call them", async () => {
    await asUser(db, null, async (tx) => {
      for (const [sql, params] of calls) expect(await fails(tx, () => tx.query(sql, params))).toMatch(/permission denied/);
    });
  });

  it("internal helpers cannot be called by anyone outside", async () => {
    await asUser(db, admin, async (tx) => {
      expect(await fails(tx, () => tx.query("select public._audit($1, 'x', 'y')", [admin]))).toMatch(/permission denied/);
      expect(await fails(tx, () => tx.query("select public.import_question_batch($1, '[]')", [physics]))).toMatch(/permission denied/);
    });
  });

  it("admins can no longer write tables directly (so nothing skips the log)", async () => {
    await asUser(db, admin, async (tx) => {
      expect(await fails(tx, () => tx.query("update public.questions set is_active = false"))).toMatch(/permission denied/);
      expect(await fails(tx, () => tx.query("update public.settings set value = 'true'"))).toMatch(/permission denied/);
      expect(await fails(tx, () => tx.query("insert into public.admin_audit_log (admin_id, action, target) values ($1, 'x', 'y')", [admin]))).toMatch(/permission denied/);
      // reading still works
      expect((await tx.query("select 1 from public.question_keys")).rows.length).toBe(6);
    });
  });
});

describe("questions", () => {
  it("creates a question with the next free ID and logs it", async () => {
    await asUser(db, admin, async (tx) => {
      const a = await one<{ external_id: string; version: number }>(tx, "select public.admin_save_question(null, $1) as r", [JSON.stringify(question(optics, { subject_id: physics }))]);
      const b = await one<{ external_id: string }>(tx, "select public.admin_save_question('', $1) as r", [JSON.stringify(question(optics, { subject_id: physics, question_text: "Another" }))]);
      expect(a).toMatchObject({ external_id: "PHY-ADM-0001", version: 1 });
      expect(b.external_id).toBe("PHY-ADM-0002");
      expect(await auditCount(tx, "question.create")).toBe(2);
      const key = await one<number>(tx, "select k.correct_option as r from public.question_keys k join public.questions q on q.id = k.question_id where q.external_id = 'PHY-ADM-0001'");
      expect(key).toBe(1);
    });
  });

  it("an edit becomes a new version; the old one stays for old attempts", async () => {
    await asUser(db, admin, async (tx) => {
      const r = await one<{ version: number; changed: boolean }>(tx, "select public.admin_save_question('PHY-VC-1001', $1) as r",
        [JSON.stringify(question(vectors, { subtopic: "geometry scaling", correct_option: 2 }))]);
      expect(r).toMatchObject({ version: 2, changed: true });
      const rows = (await tx.query<{ version: number; is_current: boolean; source: string }>(
        "select version, is_current, source from public.questions where external_id = 'PHY-VC-1001' order by version")).rows;
      expect(rows).toEqual([{ version: 1, is_current: false, source: "import" }, { version: 2, is_current: true, source: "admin" }]);
      const log = await one<{ answer_changed: boolean }>(tx, "select details as r from public.admin_audit_log where action = 'question.edit'");
      expect(log.answer_changed).toBe(true);

      // saving the same thing again changes nothing
      const again = await one<{ changed: boolean }>(tx, "select public.admin_save_question('PHY-VC-1001', $1) as r",
        [JSON.stringify(question(vectors, { subtopic: "geometry scaling", correct_option: 2 }))]);
      expect(again.changed).toBe(false);
      expect(await auditCount(tx, "question.edit")).toBe(1);
    });
  });

  it("refuses bad input: repeated options, a topic of another subject, a taken ID", async () => {
    await asUser(db, admin, async (tx) => {
      const save = (id: string | null, q: object) => () => tx.query("select public.admin_save_question($1, $2)", [id, JSON.stringify(q)]);
      expect(await fails(tx, save(null, question(optics, { subject_id: physics, options: ["a", "a", "b", "c"] })))).toMatch(/invalid_input/);
      expect(await fails(tx, save(null, question(optics, { subject_id: physics, correct_option: 4 })))).toMatch(/invalid_input/);
      expect(await fails(tx, save(null, question(optics, { subject_id: physics, question_text: "  " })))).toMatch(/invalid_input/);
      expect(await fails(tx, save(null, question(optics, { subject_id: maths })))).toMatch(/topic_subject_mismatch/);
      expect(await fails(tx, save("PHY-NEW-1", question(optics, { subject_id: physics, external_id: "x" })))).toBe("(no error)");
      expect(await fails(tx, save("phy-new-1", question(optics, { subject_id: physics })))).toMatch(/(no error)/); // same ID = edit
      expect(await fails(tx, save("BAD ID", question(optics, { subject_id: physics })))).toMatch(/invalid_input/);
    });
  });

  it("deactivates, moves one question, and moves a whole subtopic", async () => {
    await asUser(db, admin, async (tx) => {
      await tx.query("select public.admin_set_question_active('PHY-VC-1006', false)");
      expect(await one<boolean>(tx, "select is_active as r from public.questions where external_id = 'PHY-VC-1006' and is_current")).toBe(false);
      expect(await fails(tx, () => tx.query("select public.admin_set_question_active('NOPE-1', false)"))).toMatch(/not_found/);

      expect(await one<number>(tx, "select public.admin_move_questions(array['PHY-VC-1004'], $1, 'Mirrors') as r", [optics])).toBe(1);
      // the geometry-scaling fix: all three questions of that subtopic in one step
      expect(await one<number>(tx, "select public.admin_move_subtopic($1, 'geometry scaling', $2) as r", [vectors, optics])).toBe(3);
      const moved = (await tx.query<{ n: string }>("select count(*)::text as n from public.questions where topic_id = $1 and is_current", [optics])).rows[0].n;
      expect(moved).toBe("4");
      // a Maths topic is refused
      const mathsTopic = await one<string>(tx, "select id as r from public.topics where subject_id = $1 limit 1", [maths]).catch(() => null);
      if (mathsTopic) expect(await fails(tx, () => tx.query("select public.admin_move_questions(array['PHY-VC-1005'], $1)", [mathsTopic]))).toMatch(/topic_subject_mismatch/);
      expect(await auditCount(tx, "question.move")).toBe(2);
    });
  });
});

describe("bulk import", () => {
  const item = (id: string, hash: string, topic = "Vectors") => ({
    external_id: id, topic, subtopic: "", difficulty: "easy", style: null, question_text: `Text ${id}`,
    options: ["a", "b", "c", "d"], has_latex: false, correct_option: 0, solution: "", content_hash: hash,
  });

  it("previews without changing anything, then imports and logs", async () => {
    await asUser(db, admin, async (tx) => {
      await tx.query("select public.admin_save_question('PHY-VC-1003', $1)", [JSON.stringify(question(vectors))]); // admin-edited
      const items = JSON.stringify([
        item("PHY-NEW-2001", "h1", "Waves"), item("PHY-VC-1001", "hash-PHY-VC-1001"), item("PHY-VC-1002", "changed"), item("PHY-VC-1003", "changed"),
      ]);
      const preview = await one<Record<string, unknown>>(tx, "select public.admin_import_preview($1, $2) as r", [physics, items]);
      expect(preview).toMatchObject({ new: 1, unchanged: 1, changed: 1, protected: ["PHY-VC-1003"], changed_ids: ["PHY-VC-1002"], new_topics: ["Waves"] });
      expect(await one<string>(tx, "select count(*)::text as r from public.questions where external_id = 'PHY-NEW-2001'")).toBe("0");

      const done = await one<Record<string, unknown>>(tx, "select public.admin_import_questions($1, $2) as r", [physics, items]);
      expect(done).toMatchObject({ inserted: 1, updated: 1, unchanged: 1, protected_admin_edits: ["PHY-VC-1003"] });
      expect(await auditCount(tx, "question.import")).toBe(1);
    });
  });
});

describe("topics", () => {
  it("renaming updates the templates that use the name", async () => {
    await asUser(db, admin, async (tx) => {
      await tx.query("select public.admin_update_topic($1, 'Vectors & Measurements', 45)", [vectors]);
      const sections = await one<{ topics: string[]; topic_distribution: Record<string, number> }[]>(tx, "select sections as r from public.test_templates where id = $1", [templateId]);
      expect(sections[0].topics.sort()).toEqual(["Optics", "Vectors & Measurements"]);
      expect(sections[0].topic_distribution).toEqual({ "Vectors & Measurements": 3, Optics: 1 });
      expect(await one<string>(tx, "select default_weight::text as r from public.topics where id = $1", [vectors])).toBe("45.000");
      expect(await fails(tx, () => tx.query("select public.admin_update_topic($1, 'optics', 1)", [vectors]))).toMatch(/duplicate_name/);
      expect(await fails(tx, () => tx.query("select public.admin_create_topic($1, 'OPTICS')", [physics]))).toMatch(/duplicate_name/);
    });
  });

  it("merging moves questions, students' stats, template weights and the topic weight", async () => {
    // a student's stats on both topics, written as the server does
    await db.query(
      `insert into public.user_topic_stats (user_id, topic_id, subtopic, attempted, correct, total_time_seconds, history)
       values ($1, $2, '', 4, 1, 40, '[{"attempt_id":"a1","at":"2026-01-01T00:00:00Z","attempted":4,"correct":1}]'),
              ($1, $3, '', 2, 2, 20, '[{"attempt_id":"a1","at":"2026-01-01T00:00:00Z","attempted":2,"correct":2}]')`,
      [student, vectors, optics],
    );
    try {
      await asUser(db, admin, async (tx) => {
        await tx.query("select public.admin_merge_topics($1, $2)", [vectors, optics]);
        expect(await one<string>(tx, "select count(*)::text as r from public.topics where id = $1", [vectors])).toBe("0");
        expect(await one<string>(tx, "select count(*)::text as r from public.questions where topic_id = $1", [optics])).toBe("6");
        expect(await one<string>(tx, "select default_weight::text as r from public.topics where id = $1", [optics])).toBe("100.000");
        await tx.exec("reset role"); // admins cannot read students' stats; check them with full rights
        const stat = (await tx.query<{ attempted: number; correct: number; history: { attempted: number }[] }>(
          "select attempted, correct, history from public.user_topic_stats where user_id = $1", [student])).rows;
        expect(stat).toHaveLength(1);
        expect(stat[0]).toMatchObject({ attempted: 6, correct: 3 });
        expect(stat[0].history).toHaveLength(1); // same attempt combined
        expect(stat[0].history[0].attempted).toBe(6);
        const sections = await one<{ topics: string[]; topic_distribution: Record<string, number> }[]>(tx, "select sections as r from public.test_templates where id = $1", [templateId]);
        expect(sections[0].topics).toEqual(["Optics"]);
        expect(sections[0].topic_distribution).toEqual({ Optics: 4 });
        expect(await auditCount(tx, "topic.merge")).toBe(1);
      });
    } finally {
      await db.query("delete from public.user_topic_stats");
    }
  });
});

describe("templates and settings", () => {
  const template = (extra: object = {}) => ({
    slug: "optics-quiz", code: "OPT-Q", name: "Optics Quiz", description: "", type: "topic", duration_minutes: 20,
    sections: [{ subject: "physics", count: 10, topics: ["Optics"], topic_distribution: null, difficulty_mix: { easy: 0.5, medium: 0.5 } }],
    marking_scheme: { correct: 1, wrong: -0.25, unanswered: 0 }, is_published: true, is_free: true, required_product: null, sort_order: 9,
    ...extra,
  });

  it("creates, edits and deletes a template", async () => {
    await asUser(db, admin, async (tx) => {
      const id = await one<string>(tx, "select public.admin_save_template(null, $1) as r", [JSON.stringify(template())]);
      await tx.query("select public.admin_save_template($1, $2)", [id, JSON.stringify(template({ name: "Optics Quiz 2", duration_minutes: 25 }))]);
      expect(await one<string>(tx, "select name || ' ' || duration_minutes as r from public.test_templates where id = $1", [id])).toBe("Optics Quiz 2 25");
      expect(await fails(tx, () => tx.query("select public.admin_save_template(null, $1)", [JSON.stringify(template())]))).toMatch(/duplicate_slug/);
      await tx.query("select public.admin_delete_template($1)", [id]);
      expect(await auditCount(tx, "template.create") + await auditCount(tx, "template.edit") + await auditCount(tx, "template.delete")).toBe(3);
    });
  });

  it("refuses broken templates", async () => {
    await asUser(db, admin, async (tx) => {
      const bad = [
        { sections: [] },
        { sections: [{ subject: "chemistry", count: 10, difficulty_mix: { easy: 1 } }] },
        { sections: [{ subject: "physics", count: 0, difficulty_mix: { easy: 1 } }] },
        { sections: [{ subject: "physics", count: 10, difficulty_mix: { easy: 0 } }] },
        { sections: [{ subject: "physics", count: 10, topics: ["Astrology"], difficulty_mix: { easy: 1 } }] },
        { sections: [{ subject: "physics", count: 10, topic_distribution: { Optics: -1 }, difficulty_mix: { easy: 1 } }] },
      ];
      for (const b of bad) expect(await fails(tx, () => tx.query("select public.admin_save_template(null, $1)", [JSON.stringify(template(b))]))).toMatch(/template_invalid/);
      for (const b of [{ duration_minutes: 0 }, { marking_scheme: { correct: 1, wrong: 1, unanswered: 0 } }, { slug: "Bad Slug" }, { is_free: false }]) {
        expect(await fails(tx, () => tx.query("select public.admin_save_template(null, $1)", [JSON.stringify(template(b))]))).toMatch(/invalid_input/);
      }
    });
  });

  it("changes existing settings only, keeping their type", async () => {
    await asUser(db, admin, async (tx) => {
      await tx.query("select public.admin_set_setting('percentile_min_attempts', '50'::jsonb)");
      expect(await one<number>(tx, "select value as r from public.settings where key = 'percentile_min_attempts'")).toBe(50);
      expect(await fails(tx, () => tx.query("select public.admin_set_setting('percentile_min_attempts', '\"lots\"'::jsonb)"))).toMatch(/invalid_input/);
      expect(await fails(tx, () => tx.query("select public.admin_set_setting('percentile_min_attempts', '-1'::jsonb)"))).toMatch(/invalid_input/);
      expect(await fails(tx, () => tx.query("select public.admin_set_setting('made_up', 'true'::jsonb)"))).toMatch(/unknown_setting/);
      const log = await one<{ from: number; to: number }>(tx, "select details as r from public.admin_audit_log where action = 'setting.update'");
      expect(log).toEqual({ from: 30, to: 50 });
    });
  });
});

describe("stats", () => {
  it("counts users and attempts, and flags a question whose key looks wrong", async () => {
    // 10 students answer PHY-VC-1002; 8 pick the same "wrong" option: suspicious
    await db.query(
      `insert into public.test_templates (exam_id, slug, code, name, type, duration_minutes, sections, is_published, is_free)
       select id, 'one-q', 'ONE', 'One', 'subject', 5, '[{"subject":"physics","count":1,"difficulty_mix":{"medium":1}}]', false, true
       from public.exams limit 1`,
    );
    const qid = (await db.query<{ id: string }>("select id from public.questions where external_id = 'PHY-VC-1002'")).rows[0].id;
    const users: string[] = [];
    for (let i = 0; i < 10; i++) {
      const u = await createUser(db, `s${i}@example.com`);
      users.push(u);
      const a = (await db.query<{ id: string }>(
        `insert into public.attempts (user_id, template_snapshot, ends_at, status, submitted_at)
         values ($1, '{}', now() + interval '1 hour', 'submitted', now()) returning id`, [u])).rows[0].id;
      await db.query("insert into public.attempt_questions (attempt_id, question_id, position, option_order) values ($1, $2, 0, '{0,1,2,3}')", [a, qid]);
      await db.query("insert into public.responses (attempt_id, question_id, selected_option) values ($1, $2, $3)", [a, qid, i < 8 ? 2 : 0]);
    }
    try {
      await asUser(db, admin, async (tx) => {
        const s = await one<{
          users: number; finished: number; per_day: { date: string; started: number }[];
          suspicious: { external_id: string; accuracy: number; top_wrong: number; top_wrong_pct: number }[];
          hardest: { external_id: string }[];
        }>(tx, "select public.admin_stats(30, 10) as r");
        expect(s.users).toBe(12);
        expect(s.finished).toBe(10);
        expect(s.per_day).toHaveLength(30);
        expect(s.per_day.at(-1)!.started).toBe(10);
        expect(s.suspicious).toEqual([expect.objectContaining({ external_id: "PHY-VC-1002", accuracy: 20, top_wrong: 2, top_wrong_pct: 80 })]);
        expect(s.hardest[0].external_id).toBe("PHY-VC-1002");
      });
    } finally {
      await db.query("delete from auth.users where email like 's%@example.com' and email <> 'student@example.com'");
    }
  });
});
