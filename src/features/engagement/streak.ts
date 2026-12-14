import { addDays, daysBetween, weekdayShort } from "./days";

/** Questions a student must answer (in finished tests) for a day to count. */
export const DAILY_GOAL = 10;
/** How far back the streak is counted. */
export const STREAK_LOOKBACK_DAYS = 120;

export type DayState = "done" | "rest" | "missed" | "today";

export type Streak = {
  /** practice days in the current streak (rest days are not counted) */
  current: number;
  /** questions answered today */
  todayCount: number;
  doneToday: boolean;
  /** the last 7 days, oldest first, ending today */
  week: { key: string; label: string; state: DayState; count: number }[];
  /** true if a rest day was already used in the last 6 days, so missing today would end the streak */
  restUsedRecently: boolean;
};

/**
 * The forgiving streak. A day counts when the student answered at least
 * DAILY_GOAL questions that day. One missed day in any 7 days is a free "rest
 * day"; a second miss within 7 days (e.g. two days in a row) ends the streak.
 * Today never breaks the streak: it is still open.
 *
 * `answeredByDay` maps day keys to questions answered that day.
 */
export function computeStreak(answeredByDay: ReadonlyMap<string, number>, today: string): Streak {
  const done = (key: string) => (answeredByDay.get(key) ?? 0) >= DAILY_GOAL;
  const todayCount = answeredByDay.get(today) ?? 0;
  const doneToday = todayCount >= DAILY_GOAL;

  let current = doneToday ? 1 : 0;
  const rests: string[] = []; // committed rest days (with practice before them)
  let pending: string | null = null; // a miss that becomes a rest day if practice is found before it
  for (let i = 1; i <= STREAK_LOOKBACK_DAYS; i++) {
    const key = addDays(today, -i);
    if (done(key)) {
      current++;
      if (pending) {
        rests.push(pending);
        pending = null;
      }
      continue;
    }
    // a miss: forgivable only if no other rest day is within 7 days of it
    const latestRest = pending ?? rests[rests.length - 1];
    if (latestRest && daysBetween(key, latestRest) < 7) break;
    pending = key;
  }
  // a miss only becomes a rest day if there was practice before it (`pending` is dropped)
  const restSet = new Set(rests);

  const week = Array.from({ length: 7 }, (_, n) => {
    const key = addDays(today, n - 6);
    const count = answeredByDay.get(key) ?? 0;
    const state: DayState = done(key) ? "done" : key === today ? "today" : restSet.has(key) ? "rest" : "missed";
    return { key, label: weekdayShort(key), state, count };
  });

  const restUsedRecently = rests.some((r) => daysBetween(r, today) < 7);

  return { current, todayCount, doneToday, week, restUsedRecently };
}
