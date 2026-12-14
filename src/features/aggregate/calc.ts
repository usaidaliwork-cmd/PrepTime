/**
 * NUST undergraduate aggregate (NET basis), as publicly reported for 2026:
 * NET 75% + HSSC/FSc 15% + SSC/Matric 10%. Kept here in one place so it is
 * easy to update if NUST changes it. Pure functions, safe in the browser.
 */

export const WEIGHTS = { net: 0.75, hssc: 0.15, ssc: 0.1 } as const;
export const NET_TOTAL = 200;
/** NUST asks for at least 60% in both SSC and HSSC for engineering. */
export const MIN_PERCENT = 60;

export type Marks = { obtained: number; total: number };

export function percentOf({ obtained, total }: Marks): number | null {
  if (!Number.isFinite(obtained) || !Number.isFinite(total) || total <= 0 || obtained < 0 || obtained > total) return null;
  return (obtained / total) * 100;
}

export type Aggregate = {
  sscPercent: number;
  hsscPercent: number;
  netPercent: number;
  /** each part's points out of 100 */
  parts: { net: number; hssc: number; ssc: number };
  aggregate: number;
  /** below the 60% SSC / HSSC minimum */
  ineligible: ("ssc" | "hssc")[];
};

export function computeAggregate(ssc: Marks, hssc: Marks, netScore: number): Aggregate | null {
  const sscPercent = percentOf(ssc);
  const hsscPercent = percentOf(hssc);
  const netPercent = percentOf({ obtained: netScore, total: NET_TOTAL });
  if (sscPercent === null || hsscPercent === null || netPercent === null) return null;
  const parts = {
    net: netPercent * WEIGHTS.net,
    hssc: hsscPercent * WEIGHTS.hssc,
    ssc: sscPercent * WEIGHTS.ssc,
  };
  const ineligible: Aggregate["ineligible"] = [];
  if (sscPercent < MIN_PERCENT) ineligible.push("ssc");
  if (hsscPercent < MIN_PERCENT) ineligible.push("hssc");
  return { sscPercent, hsscPercent, netPercent, parts, aggregate: parts.net + parts.hssc + parts.ssc, ineligible };
}

export type NetNeeded =
  | { kind: "ok"; score: number } // NET marks (out of 200) needed, rounded up
  | { kind: "already" } // reached even with 0 in NET
  | { kind: "impossible"; best: number }; // not reachable even with 200/200; best possible aggregate

/** The NET score (out of 200) needed to reach a target aggregate. */
export function netNeededFor(target: number, ssc: Marks, hssc: Marks): NetNeeded | null {
  const sscPercent = percentOf(ssc);
  const hsscPercent = percentOf(hssc);
  if (sscPercent === null || hsscPercent === null || !Number.isFinite(target) || target <= 0 || target > 100) return null;
  const fromSchool = sscPercent * WEIGHTS.ssc + hsscPercent * WEIGHTS.hssc;
  const netPercent = (target - fromSchool) / WEIGHTS.net;
  if (netPercent <= 0) return { kind: "already" };
  // a small tolerance so float noise never asks for one extra mark
  const score = Math.ceil((netPercent / 100) * NET_TOTAL - 1e-9);
  if (score > NET_TOTAL) return { kind: "impossible", best: fromSchool + 100 * WEIGHTS.net };
  return { kind: "ok", score };
}

/** "78.43" style, two decimals, like NUST's merit lists. */
export function fmt(n: number): string {
  return n.toFixed(2);
}
