import type { SaveItem } from "../types";

/**
 * Background saving for the exam screen.
 *
 * Every answer change goes into this queue and the screen updates at once.
 * The queue sends changes to the server a moment later (several changes in
 * one request). If sending fails (bad internet), the changes stay queued,
 * are kept in the browser's storage (so closing the tab loses nothing), and
 * are retried with growing pauses (1 s, 2 s, 4 s … up to 30 s).
 *
 * Only the latest change per question is kept, and the server accepts the
 * same change twice, so retries are always safe.
 */

export type SaveStatus = "saved" | "saving" | "offline" | "closed";

export type SendResult =
  | { ok: true }
  /** closed: the test is over (time up or already submitted); stop sending */
  | { ok: false; closed: true }
  /** any other failure: try again later */
  | { ok: false; closed?: false };

export type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type SaveQueueOptions = {
  send: (items: SaveItem[], opts: { keepalive: boolean }) => Promise<SendResult>;
  onStatus?: (status: SaveStatus) => void;
  storage?: KeyValueStore | null;
  storageKey?: string;
  debounceMs?: number;
  /** replaceable for tests */
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
};

const MAX_RETRY_MS = 30_000;

export class SaveQueue {
  private pending = new Map<number, SaveItem>();
  private inFlight = new Map<number, SaveItem>();
  private sending: Promise<void> | null = null;
  private timer: unknown = null;
  private failures = 0;
  private status: SaveStatus = "saved";
  private readonly o: Required<Omit<SaveQueueOptions, "storage" | "storageKey" | "onStatus">> &
    Pick<SaveQueueOptions, "storage" | "storageKey" | "onStatus">;

  constructor(options: SaveQueueOptions) {
    this.o = {
      debounceMs: 600,
      setTimer: (fn, ms) => setTimeout(fn, ms),
      clearTimer: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
      ...options,
    };
  }

  /** Changes saved on this device but not yet confirmed by the server (from a previous visit). */
  restore(): SaveItem[] {
    const { storage, storageKey } = this.o;
    if (!storage || !storageKey) return [];
    try {
      const raw = storage.getItem(storageKey);
      const items = raw ? (JSON.parse(raw) as SaveItem[]) : [];
      const valid = Array.isArray(items) ? items.filter(isSaveItem) : [];
      for (const item of valid) this.pending.set(item.position, item);
      if (valid.length > 0) this.schedule(0);
      return valid;
    } catch {
      return [];
    }
  }

  getStatus(): SaveStatus {
    return this.status;
  }

  /** True when every change has reached the server. */
  isIdle(): boolean {
    return this.pending.size === 0 && this.inFlight.size === 0;
  }

  enqueue(item: SaveItem): void {
    if (this.status === "closed") return;
    this.pending.set(item.position, item);
    this.persist();
    if (this.status !== "offline") this.setStatus("saving");
    this.schedule(this.failures > 0 ? this.retryDelay() : this.o.debounceMs);
  }

  /**
   * Send everything now. Resolves once this round is done (it may still have
   * failed; check isIdle()). keepalive lets the request finish after the tab closes.
   */
  async flush({ keepalive = false }: { keepalive?: boolean } = {}): Promise<void> {
    this.cancelTimer();
    if (this.sending) {
      await this.sending;
      if (this.pending.size > 0 && this.status !== "closed") return this.flush({ keepalive });
      return;
    }
    if (this.pending.size === 0 || this.status === "closed") return;

    for (const [k, v] of this.pending) this.inFlight.set(k, v);
    this.pending.clear();
    const batch = [...this.inFlight.values()];
    this.setStatus("saving");

    this.sending = (async () => {
      let result: SendResult;
      try {
        result = await this.o.send(batch, { keepalive });
      } catch {
        result = { ok: false };
      }
      if (result.ok) {
        this.failures = 0;
        this.inFlight.clear();
        this.persist();
        if (this.pending.size > 0) this.schedule(this.o.debounceMs);
        else this.setStatus("saved");
      } else if (result.closed) {
        this.inFlight.clear();
        this.pending.clear();
        this.persist();
        this.setStatus("closed");
      } else {
        // put the items back, unless a newer change for the same question arrived meanwhile
        for (const [k, v] of this.inFlight) if (!this.pending.has(k)) this.pending.set(k, v);
        this.inFlight.clear();
        this.failures += 1;
        this.persist();
        this.setStatus("offline");
        this.schedule(this.retryDelay());
      }
    })();
    try {
      await this.sending;
    } finally {
      this.sending = null;
    }
  }

  /** Stop timers (when the exam screen closes). */
  dispose(): void {
    this.cancelTimer();
  }

  private retryDelay(): number {
    return Math.min(1000 * 2 ** Math.max(0, this.failures - 1), MAX_RETRY_MS);
  }

  private schedule(ms: number): void {
    this.cancelTimer();
    this.timer = this.o.setTimer(() => {
      this.timer = null;
      void this.flush();
    }, ms);
  }

  private cancelTimer(): void {
    if (this.timer !== null) {
      this.o.clearTimer(this.timer);
      this.timer = null;
    }
  }

  private persist(): void {
    const { storage, storageKey } = this.o;
    if (!storage || !storageKey) return;
    try {
      const all = new Map(this.inFlight);
      for (const [k, v] of this.pending) all.set(k, v);
      if (all.size === 0) storage.removeItem(storageKey);
      else storage.setItem(storageKey, JSON.stringify([...all.values()]));
    } catch {
      // storage full or blocked (private mode): saving still works online
    }
  }

  private setStatus(status: SaveStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.o.onStatus?.(status);
  }
}

function isSaveItem(x: unknown): x is SaveItem {
  if (typeof x !== "object" || x === null) return false;
  const i = x as Record<string, unknown>;
  return (
    Number.isInteger(i.position) &&
    (i.selected === null || (Number.isInteger(i.selected) && (i.selected as number) >= 0 && (i.selected as number) <= 3)) &&
    typeof i.marked === "boolean" &&
    Number.isInteger(i.time)
  );
}
