/** Rate limits (migration 8). */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser, type Db } from "./harness";

let db: Db;
let alice: string;
let bob: string;

beforeAll(async () => {
  db = await createTestDb();
  alice = await createUser(db, "alice@example.com");
  bob = await createUser(db, "bob@example.com");
});
afterAll(async () => db?.close());

const hit = async (key: string, max: number, win = 60) =>
  (await db.query<{ ok: boolean }>("select public.rate_limit_hit($1, $2, $3) as ok", [key, max, win])).rows[0].ok;

describe("rate limits", () => {
  it("allows up to the limit in a window, then refuses", async () => {
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await hit("login:ip:1.2.3.4", 3));
    expect(results).toEqual([true, true, true, false, false]);
    expect(await hit("login:ip:5.6.7.8", 3)).toBe(true); // other keys are separate
  });

  it("starts a fresh window once the old one is over", async () => {
    expect(await hit("reset:ip:9.9.9.9", 1)).toBe(true);
    expect(await hit("reset:ip:9.9.9.9", 1)).toBe(false);
    await db.query("update public.rate_limits set window_start = now() - interval '2 minutes' where key = 'reset:ip:9.9.9.9'");
    expect(await hit("reset:ip:9.9.9.9", 1)).toBe(true);
  });

  it("students can only use their own fixed limits", async () => {
    await asUser(db, alice, async (tx) => {
      const r = await tx.query<{ ok: boolean }>("select public.rate_limit_me('start') as ok");
      expect(r.rows[0].ok).toBe(true);
      await expect(tx.query("select public.rate_limit_me('anything')")).rejects.toThrow(/invalid_input/);
    });
    // the server-only function and the table are closed to students and visitors
    await expect(asUser(db, alice, (tx) => tx.query("select public.rate_limit_hit('login:ip:x', 1000000, 1)"))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, alice, (tx) => tx.query("select * from public.rate_limits"))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, null, (tx) => tx.query("select public.rate_limit_me('save')"))).rejects.toThrow(/permission denied/);
  });

  it("one student's limit does not affect another", async () => {
    await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: alice })]);
    for (let i = 0; i < 30; i++) await db.query("select public.rate_limit_me('start')");
    const aliceOver = (await db.query<{ ok: boolean }>("select public.rate_limit_me('start') as ok")).rows[0].ok;
    await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: bob })]);
    const bobOk = (await db.query<{ ok: boolean }>("select public.rate_limit_me('start') as ok")).rows[0].ok;
    await db.query("select set_config('request.jwt.claims', '', false)");
    expect(aliceOver).toBe(false);
    expect(bobOk).toBe(true);
  });
});
