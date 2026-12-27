/** Book download counts (migration 14). */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser, type Db } from "./harness";

let db: Db;
let student: string;
let boss: string;
type Totals = { book: string; total: number; last_7_days: number; today: number };
const totals = "select book, total::int, last_7_days::int, today::int from public.book_download_totals() order by book";

beforeAll(async () => {
  db = await createTestDb();
  student = await createUser(db, "student@example.com");
  boss = await createUser(db, "boss@example.com");
  await db.query("update public.profiles set role = 'admin' where id = $1", [boss]);
});
afterAll(async () => db?.close());

describe("book downloads", () => {
  it("counts per book and per day, and admins see the totals", async () => {
    for (const b of ["practice-mcqs", "practice-mcqs", "worked-solutions"]) await db.query("select public.count_book_download($1)", [b]);
    await db.query("insert into public.book_downloads values ((now() at time zone 'Asia/Karachi')::date - 7, 'practice-mcqs', 5)");
    const { rows } = await asUser(db, boss, (tx) => tx.query<Totals>(totals));
    expect(rows).toEqual([
      { book: "practice-mcqs", total: 7, last_7_days: 2, today: 2 },
      { book: "worked-solutions", total: 1, last_7_days: 1, today: 1 },
    ]);
  });

  it("refuses unknown books", async () => {
    await expect(db.query("select public.count_book_download('other')")).rejects.toThrow(/check constraint/);
  });

  it("students and visitors can neither read nor change the counts", async () => {
    expect((await asUser(db, student, (tx) => tx.query(totals))).rows).toEqual([]);
    expect((await asUser(db, student, (tx) => tx.query("select * from public.book_downloads"))).rows).toEqual([]);
    for (const who of [student, null]) {
      await expect(asUser(db, who, (tx) => tx.query("select public.count_book_download('practice-mcqs')"))).rejects.toThrow(/permission denied/);
      await expect(asUser(db, who, (tx) => tx.query("update public.book_downloads set clicks = 999"))).rejects.toThrow(/permission denied/);
    }
    await expect(asUser(db, null, (tx) => tx.query(totals))).rejects.toThrow(/permission denied/);
  });

  it("stops counting past the hourly cap", async () => {
    await db.query("update public.rate_limits set hits = 500 where key = 'book-download:all'");
    await db.query("select public.count_book_download('worked-solutions')");
    const { rows } = await asUser(db, boss, (tx) => tx.query<Totals>(totals));
    expect(rows[1].total).toBe(1);
  });
});
