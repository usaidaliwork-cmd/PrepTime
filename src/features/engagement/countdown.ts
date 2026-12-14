import { addDays, daysBetween, isDayKey } from "./days";

/** How far ahead a NET date may be set. */
export const MAX_NET_DAYS_AHEAD = 730;

export type Countdown =
  | { kind: "unset" }
  | { kind: "upcoming"; netDate: string; daysLeft: number }
  | { kind: "today"; netDate: string }
  | { kind: "passed"; netDate: string };

export function countdownFor(netDate: unknown, today: string): Countdown {
  if (!isDayKey(netDate)) return { kind: "unset" };
  const daysLeft = daysBetween(today, netDate);
  if (daysLeft > 0) return { kind: "upcoming", netDate, daysLeft };
  if (daysLeft === 0) return { kind: "today", netDate };
  return { kind: "passed", netDate };
}

/** A NET date a student may choose: today up to two years ahead. */
export function validNetDate(value: unknown, today: string): value is string {
  return isDayKey(value) && value >= today && value <= addDays(today, MAX_NET_DAYS_AHEAD);
}
