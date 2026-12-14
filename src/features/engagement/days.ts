/**
 * Calendar days in Pakistan time (Asia/Karachi, UTC+5, no daylight saving).
 * A "day key" is "YYYY-MM-DD". Pure functions, safe on server and client.
 */

export const TIME_ZONE = "Asia/Karachi";

const keyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** The Pakistan calendar day of a moment, e.g. "2026-12-14". */
export function dayKey(at: Date): string {
  return keyFormat.format(at);
}

export function isDayKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Day key `n` days after `key` (negative for before). */
export function addDays(key: string, n: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (positive if `to` is later). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** "Mon", "Tue", … for a day key. */
export function weekdayShort(key: string): string {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
}

/** "Sat 10 Jul 2027" for a day key. */
export function longDate(key: string): string {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
