/**
 * Countdown maths. The end time comes from the server; the device clock may
 * be wrong, so we measure how far off it is once (when the page loads) and
 * correct for it.
 */

/** Milliseconds to add to the device clock to get the server clock. */
export function clockOffset(serverNowIso: string, deviceNowMs: number): number {
  const server = Date.parse(serverNowIso);
  return Number.isFinite(server) ? server - deviceNowMs : 0;
}

export function remainingMs(endsAtIso: string, offsetMs: number, deviceNowMs: number): number {
  return Math.max(0, Date.parse(endsAtIso) - (deviceNowMs + offsetMs));
}

/** Whole minutes shown on the timer, like the real test (rounded up, so "1" until the very end). */
export function displayMinutes(ms: number): number {
  return Math.ceil(ms / 60_000);
}

/** "79 min 05 s" for the tooltip. */
export function formatMinutesSeconds(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m} min ${String(s).padStart(2, "0")} s`;
}

/** The timer turns red in the last five minutes. */
export function isLowTime(ms: number): boolean {
  return ms <= 5 * 60_000;
}

/** "10:37 AM" in the student's local time. */
export function formatClockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
