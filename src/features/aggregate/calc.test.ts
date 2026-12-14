import { describe, expect, it } from "vitest";
import { computeAggregate, fmt, netNeededFor, percentOf } from "./calc";

const ssc = { obtained: 990, total: 1100 }; // 90%
const hssc = { obtained: 935, total: 1100 }; // 85%

describe("NUST aggregate", () => {
  it("weights NET 75%, HSSC 15%, SSC 10%", () => {
    const a = computeAggregate(ssc, hssc, 150)!; // NET 75%
    expect(a.parts.net).toBeCloseTo(56.25);
    expect(a.parts.hssc).toBeCloseTo(12.75);
    expect(a.parts.ssc).toBeCloseTo(9);
    expect(fmt(a.aggregate)).toBe("78.00");
    expect(a.ineligible).toEqual([]);
  });

  it("works with any totals (e.g. FSc Part-1 out of 550, Matric out of 1200)", () => {
    const a = computeAggregate({ obtained: 1080, total: 1200 }, { obtained: 467.5, total: 550 }, 150)!;
    expect(fmt(a.aggregate)).toBe("78.00");
  });

  it("flags SSC or HSSC below 60%", () => {
    expect(computeAggregate({ obtained: 650, total: 1100 }, hssc, 150)!.ineligible).toEqual(["ssc"]);
    expect(computeAggregate(ssc, { obtained: 600, total: 1100 }, 150)!.ineligible).toEqual(["hssc"]);
  });

  it("rejects impossible input", () => {
    expect(percentOf({ obtained: 1200, total: 1100 })).toBeNull();
    expect(percentOf({ obtained: -1, total: 1100 })).toBeNull();
    expect(percentOf({ obtained: 10, total: 0 })).toBeNull();
    expect(computeAggregate(ssc, hssc, 201)).toBeNull();
    expect(computeAggregate(ssc, hssc, Number.NaN)).toBeNull();
  });
});

describe("NET score needed", () => {
  it("finds the marks out of 200, rounded up", () => {
    expect(netNeededFor(78, ssc, hssc)).toEqual({ kind: "ok", score: 150 });
    expect(netNeededFor(78.01, ssc, hssc)).toEqual({ kind: "ok", score: 151 });
  });
  it("says when the target cannot be reached", () => {
    const r = netNeededFor(99, ssc, hssc);
    expect(r).toMatchObject({ kind: "impossible" });
    if (r?.kind === "impossible") expect(fmt(r.best)).toBe("96.75");
  });
  it("says when school marks alone already reach it", () => {
    expect(netNeededFor(20, ssc, hssc)).toEqual({ kind: "already" });
  });
  it("rejects a target outside 0-100", () => {
    expect(netNeededFor(0, ssc, hssc)).toBeNull();
    expect(netNeededFor(101, ssc, hssc)).toBeNull();
  });
});
