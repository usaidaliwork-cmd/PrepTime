// Answer checks for PHY-VM-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const deg = (r) => (r * 180) / Math.PI, rad = (d) => (d * Math.PI) / 180;
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const mag = (a) => Math.sqrt(dot(a, a));
const cross = ([a1, a2, a3], [b1, b2, b3]) => [a2 * b3 - a3 * b2, a3 * b1 - a1 * b3, a1 * b2 - a2 * b1];
const g = 10;

export const checks = {
  "PHY-VM-2001": () => (assert(near(Math.sqrt(9 + 25 + 30 * Math.cos(rad(60))), 7), "R"), "7 N"),
  "PHY-VM-2002": () => {
    const ok = (R) => R >= 2 && R <= 14;
    assert(!ok(15) && ok(2) && ok(10) && ok(14), "range");
    return "15 N";
  },
  "PHY-VM-2003": () => (assert(near(Math.sqrt(2 + 2 * Math.cos(rad(120))), 1), "angle"), "120°"),
  "PHY-VM-2004": () => {
    const R = [3 + 5, 4 - 4];
    assert(near(deg(Math.atan2(R[1], R[0])), 0), "dir");
    return "0°";
  },
  "PHY-VM-2005": () => (assert(near(20 * Math.cos(rad(30)), 10 * Math.sqrt(3)) && near(20 * Math.sin(rad(30)), 10), "comp"), "10√3 N and 10 N"),
  "PHY-VM-2006": () => (assert(near(deg(Math.acos(dot([1, 1, 0], [2, 0, 0]) / (mag([1, 1, 0]) * 2))), 45), "angle"), "45°"),
  "PHY-VM-2007": () => (assert(dot([2, 3, 0], [6, -4, 0]) === 0, "perp"), "6"),
  "PHY-VM-2008": () => {
    const th = Math.acos(10 / 20);
    assert(near(20 * Math.sin(th), 10 * Math.sqrt(3)), "cross");
    return "10√3";
  },
  "PHY-VM-2009": () => (assert(cross([3, 0, 0], [0, 4, 0]).join() === "0,0,12", "torque"), "12k N m"),
  "PHY-VM-2010": () => {
    // dimensions as [L, T] exponents: l = [1,0], g = [1,-2]; need [0,1]
    const sub = (a, b) => a.map((x, i) => x - b[i]), half = (a) => a.map((x) => x / 2);
    assert(half(sub([1, 0], [1, -2])).join() === "0,1", "T");
    return "T = k√(l/g)";
  },
  "PHY-VM-2011": () => "[ML²T⁻³]",
  "PHY-VM-2012": () => {
    // [M, L, T]: F = [1,1,-2], v² = [0,2,-2]
    const k = [1 - 0, 1 - 2, -2 - -2];
    assert(k.join() === "1,-1,0", "k");
    return "[ML⁻¹]";
  },
  "PHY-VM-2013": () => (assert(3 * 2 === 6, "V"), "6%"),
  "PHY-VM-2014": () => (assert(1 + 2 * 2 === 5, "g"), "5%"),
  "PHY-VM-2015": () => (assert(near(12 - 8, 4) && near(0.2 + 0.1, 0.3), "diff"), "(4.0 ± 0.3) cm"),
  "PHY-VM-2016": () => (assert("4060".length === 4, "sf"), "4"),
  "PHY-VM-2017": () => (assert(near(2.3 + 6 * (0.1 - 0.09), 2.36), "vernier"), "2.36 cm"),
  "PHY-VM-2018": () => (assert(near(3 + 20 * (0.5 / 50), 3.2), "screw"), "3.20 mm"),
  "PHY-VM-2019": () => (assert(near((10 * g) / (2 * Math.cos(rad(30))), 100 / Math.sqrt(3)), "T"), "100/√3 N ≈ 57.7 N"),
  "PHY-VM-2020": () => (assert(mag([6, -8, 0]) === 10, "unit"), "0.6i − 0.8j"),
};
