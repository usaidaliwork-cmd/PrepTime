import { describe, expect, it } from "vitest";
import { countdownFor, validNetDate } from "./countdown";
import { addDays, dayKey, daysBetween, isDayKey, weekdayShort } from "./days";
import { computeStreak, DAILY_GOAL } from "./streak";
import { pickTodayTopic, type CatalogueTopic } from "./today";

const TODAY = "2026-12-14"; // a Monday

/** Build answered-by-day from "days ago" offsets. */
function days(entries: Record<number, number>): Map<string, number> {
  return new Map(Object.entries(entries).map(([ago, n]) => [addDays(TODAY, -Number(ago)), n]));
}

describe("days (Pakistan time)", () => {
  it("uses the Karachi calendar day", () => {
    expect(dayKey(new Date("2026-12-14T18:59:00Z"))).toBe("2026-12-14"); // 23:59 PKT
    expect(dayKey(new Date("2026-12-14T19:00:00Z"))).toBe("2026-12-15"); // 00:00 PKT
  });
  it("adds and counts days across months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(daysBetween("2026-12-14", "2027-01-14")).toBe(31);
  });
  it("validates day keys", () => {
    expect(isDayKey("2027-02-28")).toBe(true);
    expect(isDayKey("2027-02-30")).toBe(false);
    expect(isDayKey("14/12/2026")).toBe(false);
    expect(isDayKey(null)).toBe(false);
    expect(weekdayShort(TODAY)).toBe("Mon");
  });
});

describe("streak", () => {
  it("is zero with no practice", () => {
    const s = computeStreak(new Map(), TODAY);
    expect(s.current).toBe(0);
    expect(s.week.map((d) => d.state)).toEqual(["missed", "missed", "missed", "missed", "missed", "missed", "today"]);
  });

  it("counts consecutive days, today included once done", () => {
    expect(computeStreak(days({ 0: 10, 1: 12, 2: 30 }), TODAY).current).toBe(3);
    expect(computeStreak(days({ 0: 10, 1: 12, 2: 30 }), TODAY).doneToday).toBe(true);
  });

  it("does not break because today is not done yet", () => {
    const s = computeStreak(days({ 0: 4, 1: 12, 2: 30 }), TODAY);
    expect(s.current).toBe(2);
    expect(s.doneToday).toBe(false);
    expect(s.todayCount).toBe(4);
  });

  it("needs the daily goal for a day to count", () => {
    expect(computeStreak(days({ 1: DAILY_GOAL - 1, 2: 20 }), TODAY).current).toBe(1); // yesterday is a rest day
    expect(computeStreak(days({ 1: DAILY_GOAL }), TODAY).current).toBe(1);
  });

  it("forgives one missed day as a rest day", () => {
    const s = computeStreak(days({ 0: 10, 2: 10, 3: 10 }), TODAY);
    expect(s.current).toBe(3);
    expect(s.week[5].state).toBe("rest"); // yesterday
    expect(s.restUsedRecently).toBe(true);
  });

  it("ends the streak after two missed days in a row", () => {
    const s = computeStreak(days({ 0: 10, 3: 10, 4: 10 }), TODAY);
    expect(s.current).toBe(1);
    expect(s.week.filter((d) => d.state === "rest")).toHaveLength(0);
  });

  it("allows only one rest day in any 7 days", () => {
    // misses 2 and 5 days ago (3 apart): the second ends the streak
    expect(computeStreak(days({ 0: 10, 1: 10, 3: 10, 4: 10, 6: 10, 7: 10 }), TODAY).current).toBe(4);
    // misses 2 and 9 days ago (7 apart): both are rest days
    expect(computeStreak(days({ 0: 10, 1: 10, 3: 10, 4: 10, 5: 10, 6: 10, 7: 10, 8: 10, 10: 10 }), TODAY).current).toBe(9);
  });

  it("does not turn misses before the first practice into rest days", () => {
    const s = computeStreak(days({ 0: 10 }), TODAY);
    expect(s.current).toBe(1);
    expect(s.week[5].state).toBe("missed");
  });
});

describe("countdown", () => {
  it("covers every case", () => {
    expect(countdownFor(null, TODAY)).toEqual({ kind: "unset" });
    expect(countdownFor("nonsense", TODAY)).toEqual({ kind: "unset" });
    expect(countdownFor("2027-01-14", TODAY)).toEqual({ kind: "upcoming", netDate: "2027-01-14", daysLeft: 31 });
    expect(countdownFor(TODAY, TODAY)).toEqual({ kind: "today", netDate: TODAY });
    expect(countdownFor("2026-12-01", TODAY).kind).toBe("passed");
  });
  it("only accepts dates from today to two years ahead", () => {
    expect(validNetDate(TODAY, TODAY)).toBe(true);
    expect(validNetDate("2026-12-13", TODAY)).toBe(false);
    expect(validNetDate(addDays(TODAY, 730), TODAY)).toBe(true);
    expect(validNetDate(addDays(TODAY, 731), TODAY)).toBe(false);
    expect(validNetDate("2027-02-30", TODAY)).toBe(false);
  });
});

describe("today's practice topic", () => {
  const catalogue: CatalogueTopic[] = [
    { id: "a", name: "Algebra", subject: "Mathematics", weight: 10, sortOrder: 1 },
    { id: "b", name: "Calculus", subject: "Mathematics", weight: 20, sortOrder: 2 },
    { id: "c", name: "Optics", subject: "Physics", weight: 5, sortOrder: 1 },
  ];

  it("prefers the weakest topic", () => {
    const pick = pickTodayTopic(catalogue, [
      { topicId: "a", attempted: 20, accuracy: 40, weak: true },
      { topicId: "c", attempted: 10, accuracy: 30, weak: true },
    ]);
    expect(pick).toMatchObject({ topicId: "c", reason: "weak" });
  });
  it("then the biggest topic not tried yet", () => {
    expect(pickTodayTopic(catalogue, [])).toMatchObject({ topicId: "b", topic: "Calculus", reason: "new" });
    expect(pickTodayTopic(catalogue, [{ topicId: "b", attempted: 5, accuracy: 90, weak: false }])).toMatchObject({ topicId: "a" });
  });
  it("then the lowest accuracy", () => {
    const records = catalogue.map((t, i) => ({ topicId: t.id, attempted: 10, accuracy: 90 - i * 10, weak: false }));
    expect(pickTodayTopic(catalogue, records)).toMatchObject({ topicId: "c", reason: "lowest" });
  });
  it("ignores topics no longer in the catalogue, and handles an empty catalogue", () => {
    expect(pickTodayTopic(catalogue, [{ topicId: "gone", attempted: 10, accuracy: 0, weak: true }])).toMatchObject({ topicId: "b" });
    expect(pickTodayTopic([], [])).toBeNull();
  });
});
