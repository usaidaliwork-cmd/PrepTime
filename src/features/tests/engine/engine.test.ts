import { describe, expect, it } from "vitest";
import type { SaveItem } from "../types";
import { afterSave, numberInSection, sectionSummary, statusOf, target } from "./navigation";
import { SaveQueue, type SendResult } from "./saveQueue";
import { clockOffset, displayMinutes, formatMinutesSeconds, isLowTime, remainingMs } from "./timer";

describe("timer", () => {
  it("corrects for a wrong device clock", () => {
    const device = Date.parse("2026-01-01T10:00:00Z");
    // device clock is 5 minutes fast compared with the server
    const offset = clockOffset("2026-01-01T09:55:00Z", device);
    const left = remainingMs("2026-01-01T10:55:00Z", offset, device);
    expect(left).toBe(60 * 60_000);
  });

  it("shows whole minutes rounded up and never goes below zero", () => {
    expect(displayMinutes(79.5 * 60_000)).toBe(80);
    expect(displayMinutes(1000)).toBe(1);
    expect(displayMinutes(0)).toBe(0);
    expect(remainingMs("2000-01-01T00:00:00Z", 0, Date.now())).toBe(0);
    expect(formatMinutesSeconds(79 * 60_000 + 5_000)).toBe("79 min 05 s");
  });

  it("turns red in the last five minutes", () => {
    expect(isLowTime(5 * 60_000 + 1)).toBe(false);
    expect(isLowTime(5 * 60_000)).toBe(true);
  });
});

// two sections: positions 0-2 (section 0) and 3-4 (section 1)
const qs = [0, 0, 0, 1, 1].map((section_index, position) => ({ position, section_index }));

describe("navigation", () => {
  it("numbers questions per section", () => {
    expect(numberInSection(qs, 1)).toEqual({ n: 2, of: 3 });
    expect(numberInSection(qs, 3)).toEqual({ n: 1, of: 2 });
  });

  it("keeps Next / Prev / First / Last inside the section, and disables them at the ends", () => {
    expect(target(qs, 0, "next")).toBe(1);
    expect(target(qs, 2, "next")).toBeNull();
    expect(target(qs, 0, "prev")).toBeNull();
    expect(target(qs, 3, "prev")).toBeNull();
    expect(target(qs, 1, "first")).toBe(0);
    expect(target(qs, 0, "first")).toBeNull();
    expect(target(qs, 3, "last")).toBe(4);
  });

  it("jumps between sections", () => {
    expect(target(qs, 1, "next-section")).toBe(3);
    expect(target(qs, 4, "prev-section")).toBe(0);
    expect(target(qs, 4, "next-section")).toBeNull();
  });

  it("Save continues into the next section", () => {
    expect(afterSave(qs, 1)).toBe(2);
    expect(afterSave(qs, 2)).toBe(3);
    expect(afterSave(qs, 4)).toBeNull();
  });

  it("works out each question's palette status", () => {
    expect(statusOf({ selected: 1, marked: false, visited: true })).toBe("answered");
    expect(statusOf({ selected: 1, marked: true, visited: true })).toBe("answered-marked");
    expect(statusOf({ selected: null, marked: true, visited: true })).toBe("marked");
    expect(statusOf({ selected: null, marked: false, visited: true })).toBe("not-answered");
    expect(statusOf({ selected: null, marked: false, visited: false })).toBe("not-visited");
  });

  it("counts answered and unanswered per section", () => {
    const answered = qs.map((q) => ({ ...q, selected: q.position % 2 === 0 ? 0 : null, marked: q.position === 1 }));
    expect(sectionSummary(answered, 2)).toEqual([
      { answered: 2, unanswered: 1, marked: 1 },
      { answered: 1, unanswered: 1, marked: 0 },
    ]);
  });
});

/** A save queue with a fake clock and a fake server. */
function setup(responses: SendResult[] = []) {
  const sent: SaveItem[][] = [];
  const timers: { fn: () => void; ms: number }[] = [];
  const store = new Map<string, string>();
  const statuses: string[] = [];
  const queue = new SaveQueue({
    send: async (items) => {
      sent.push(items);
      const r = responses.shift() ?? { ok: true };
      if ("throw" in r) throw new Error("network");
      return r;
    },
    onStatus: (s) => statuses.push(s),
    storage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => void store.set(k, v),
      removeItem: (k) => void store.delete(k),
    },
    storageKey: "answers",
    setTimer: (fn, ms) => {
      const t = { fn, ms };
      timers.push(t);
      return t;
    },
    clearTimer: (t) => {
      const i = timers.indexOf(t as (typeof timers)[number]);
      if (i >= 0) timers.splice(i, 1);
    },
  });
  /** run the next scheduled timer and wait for its request */
  const tick = async () => {
    const t = timers.shift();
    t?.fn();
    await new Promise((r) => setTimeout(r, 0));
    return t?.ms;
  };
  return { queue, sent, timers, store, statuses, tick };
}

const item = (position: number, selected: number | null, time = 1): SaveItem => ({ position, selected, marked: false, time });

describe("save queue", () => {
  it("groups quick changes into one request and keeps only the latest per question", async () => {
    const { queue, sent, tick, statuses } = setup();
    queue.enqueue(item(0, 1));
    queue.enqueue(item(1, 2));
    queue.enqueue(item(0, 3));
    expect(await tick()).toBe(600);
    expect(sent).toEqual([[item(0, 3), item(1, 2)]]);
    expect(queue.isIdle()).toBe(true);
    expect(statuses).toEqual(["saving", "saved"]);
  });

  it("keeps changes on the device while offline and retries with growing pauses", async () => {
    const { queue, sent, tick, store, statuses } = setup([{ ok: false }, { ok: false }, { ok: true }]);
    queue.enqueue(item(0, 1));
    await tick();
    expect(statuses.at(-1)).toBe("offline");
    expect(JSON.parse(store.get("answers")!)).toEqual([item(0, 1)]);
    queue.enqueue(item(1, 0)); // a new change while offline waits for the retry
    expect(await tick()).toBe(1000);
    expect(await tick()).toBe(2000);
    expect(sent.at(-1)).toEqual([item(0, 1), item(1, 0)]);
    expect(queue.isIdle()).toBe(true);
    expect(store.has("answers")).toBe(false);
    expect(statuses.at(-1)).toBe("saved");
  });

  it("does not overwrite a newer change with an older failed one", async () => {
    const { queue, sent, tick } = setup([{ ok: false }]);
    queue.enqueue(item(0, 1));
    const first = queue.flush();
    queue.enqueue(item(0, 2)); // changed while the first request was on its way
    await first;
    await tick();
    expect(sent.at(-1)).toEqual([item(0, 2)]);
  });

  it("treats a network error like being offline", async () => {
    const { queue, statuses } = setup([{ throw: true } as unknown as SendResult]);
    queue.enqueue(item(0, 1));
    await queue.flush();
    expect(statuses.at(-1)).toBe("offline");
    expect(queue.isIdle()).toBe(false);
  });

  it("stops when the server says the test is over", async () => {
    const { queue, sent, statuses } = setup([{ ok: false, closed: true }]);
    queue.enqueue(item(0, 1));
    await queue.flush();
    queue.enqueue(item(1, 1));
    await queue.flush();
    expect(sent).toHaveLength(1);
    expect(statuses.at(-1)).toBe("closed");
  });

  it("restores unsent changes after the tab was closed, ignoring broken data", async () => {
    const { queue, store, sent, tick } = setup();
    store.set("answers", JSON.stringify([item(4, 2), { position: "x" }, item(5, 9)]));
    expect(queue.restore()).toEqual([item(4, 2)]);
    await tick();
    expect(sent).toEqual([[item(4, 2)]]);
  });
});
