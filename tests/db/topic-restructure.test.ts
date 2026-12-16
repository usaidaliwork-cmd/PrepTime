/**
 * Migration 20261216000013_topic_restructure.sql runs on an empty bank (and does nothing) during
 * createTestDb(). Here we build the old topics with a few questions, run the
 * migration again, and check that questions and stats land in the new topics.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, createUser, type Db } from "./harness";

const MIGRATION = readFileSync(
  join(process.cwd(), "supabase", "migrations", "20261216000013_topic_restructure.sql"),
  "utf8",
);

let db: Db;

async function topic(subject: string, name: string): Promise<string> {
  const r = await db.query<{ id: string }>(
    `insert into public.topics (subject_id, name, default_weight)
     select id, $2, 5 from public.subjects where slug = $1 returning id`,
    [subject, name],
  );
  return r.rows[0].id;
}

async function question(subject: string, topicId: string, ext: string, version = 1, current = true) {
  await db.query(
    `insert into public.questions (external_id, version, is_current, subject_id, topic_id, subtopic, difficulty, question_text, options)
     select $1, $4, $5, s.id, $2, '', 'easy', 'Q ' || $1, '["a","b","c","d"]'::jsonb
     from public.subjects s where s.slug = $3`,
    [ext, topicId, subject, version, current],
  );
}

async function topicOf(ext: string): Promise<string[]> {
  const r = await db.query<{ name: string }>(
    `select t.name from public.questions q join public.topics t on t.id = q.topic_id
     where q.external_id = $1 order by q.version`,
    [ext],
  );
  return r.rows.map((x) => x.name);
}

async function weight(name: string): Promise<number> {
  const r = await db.query<{ w: string }>(`select default_weight as w from public.topics where name = $1`, [name]);
  return Number(r.rows[0]?.w);
}

describe("topic restructure migration", () => {
  let userId: string;

  beforeAll(async () => {
    db = await createTestDb();
    // The first run (inside createTestDb) found no old topics and created nothing.
    const none = await db.query("select 1 from public.topics");
    expect(none.rows).toHaveLength(0);

    const ag = await topic("mathematics", "Analytic Geometry");
    await question("mathematics", ag, "MATH-AG-1003", 1, false); // old version moves too
    await question("mathematics", ag, "MATH-AG-1003", 2, true);
    await question("mathematics", ag, "MATH-AG-1001");

    const ft = await topic("physics", "Fluids & Thermal Physics");
    await question("physics", ft, "PHY-FT-1003"); // Carnot -> heat
    await question("physics", ft, "PHY-FT-1001"); // viscosity -> fluids

    const el = await topic("physics", "Electronics & Communication");
    const ss = await topic("physics", "Solid State");
    await question("physics", el, "PHY-EL-1001");
    await question("physics", ss, "PHY-SS-1001");

    userId = await createUser(db, "stats@example.com");
    await db.query(
      `insert into public.user_topic_stats (user_id, topic_id, subtopic, attempted, correct, total_time_seconds, history)
       values ($1, $2, '', 4, 3, 100, '[{"a":1}]'), ($1, $3, '', 2, 1, 50, '[{"a":2}]')`,
      [userId, el, ss],
    );

    await db.exec(MIGRATION);
  });

  it("moves conic questions, every version, and renames Analytic Geometry", async () => {
    expect(await topicOf("MATH-AG-1003")).toEqual(["Conic Sections", "Conic Sections"]);
    expect(await topicOf("MATH-AG-1001")).toEqual(["Straight Lines"]);
    const r = await db.query(`select 1 from public.topics where name = 'Analytic Geometry'`);
    expect(r.rows).toHaveLength(0);
  });

  it("splits fluids and heat", async () => {
    expect(await topicOf("PHY-FT-1003")).toEqual(["Heat & Thermodynamics"]);
    expect(await topicOf("PHY-FT-1001")).toEqual(["Fluid Dynamics"]);
  });

  it("merges Solid State into Electronics & Solid State, including stats", async () => {
    expect(await topicOf("PHY-SS-1001")).toEqual(["Electronics & Solid State"]);
    expect(await topicOf("PHY-EL-1001")).toEqual(["Electronics & Solid State"]);
    const gone = await db.query(`select 1 from public.topics where name = 'Solid State'`);
    expect(gone.rows).toHaveLength(0);
    const s = await db.query<{ attempted: number; correct: number; n: number }>(
      `select attempted, correct, jsonb_array_length(history) as n from public.user_topic_stats
       where user_id = $1`,
      [userId],
    );
    expect(s.rows).toEqual([{ attempted: 6, correct: 4, n: 2 }]);
  });

  it("sets the new topic weights", async () => {
    expect(await weight("Straight Lines")).toBe(6);
    expect(await weight("Conic Sections")).toBe(9);
    expect(await weight("Linear Programming")).toBe(3);
    expect(await weight("Matric Basics")).toBe(4);
    expect(await weight("Fluid Dynamics")).toBe(1);
    expect(await weight("Heat & Thermodynamics")).toBe(4);
    expect(await weight("Electronics & Solid State")).toBe(3);
  });
});
