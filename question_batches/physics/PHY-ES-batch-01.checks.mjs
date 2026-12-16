// Answer checks for PHY-ES-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1e-30, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const k = 9e9, e = 1.6e-19;

export const checks = {
  "PHY-ES-2001": () => (assert(near((k * 1e-6 * 1e-6) / 1, 9e-3), "F"), "9 × 10⁻³ N"),
  "PHY-ES-2002": () => (assert(near(1 / 0.5 ** 2, 4), "F"), "4 times"),
  "PHY-ES-2003": () => (assert(near((2 * 2) / 2 ** 2, 1), "F"), "stays the same"),
  "PHY-ES-2004": () => "one quarter",
  "PHY-ES-2005": () => (assert(near(0.02 / 4e-6, 5000), "E"), "5000 N/C"),
  "PHY-ES-2006": () => (assert(near((k * 2e-6) / 9, 2000), "E"), "2000 N/C"),
  "PHY-ES-2007": () => {
    const x = 2;
    assert(near(4 / x ** 2, 1 / (3 - x) ** 2), "null");
    return "2 m";
  },
  "PHY-ES-2008": () => (assert(near(2 * ((k * 1e-6) / 1), 18000), "E"), "18 000 N/C"),
  "PHY-ES-2009": () => (assert(near((k * 1e-6) / 3, 3000), "V"), "3000 V"),
  "PHY-ES-2010": () => "zero",
  "PHY-ES-2011": () => (assert(near(2e-6 * 500, 1e-3), "W"), "1 × 10⁻³ J"),
  "PHY-ES-2012": () => (assert(near(e * 100, 1.6e-17), "KE"), "1.6 × 10⁻¹⁷ J"),
  "PHY-ES-2013": () => (assert(near(200 / 0.02, 1e4), "E"), "1 × 10⁴ V/m"),
  "PHY-ES-2014": () => (assert(near(e * 1e4, 1.6e-15), "F"), "1.6 × 10⁻¹⁵ N"),
  "PHY-ES-2015": () => {
    const q = (1.6e-15 * 10) / 5e4;
    assert(near(q / e, 2), `n ${q / e}`);
    return "2";
  },
  "PHY-ES-2016": () => (assert(10 * 12 === 120, "Q"), "120 μC"),
  "PHY-ES-2017": () => (assert(near(0.5 * 10e-6 * 100 ** 2, 0.05), "U"), "0.05 J"),
  "PHY-ES-2018": () => (assert(near(1 / (1 / 6 + 1 / 3), 2), "series"), "2 μF"),
  "PHY-ES-2019": () => (assert(6 + 3 === 9, "parallel"), "9 μF"),
  "PHY-ES-2020": () => (assert(near((3 * 1) / 0.5, 6), "C"), "6 times"),
  "PHY-ES-2021": () => {
    const Q = 1, C = 1, U1 = Q * Q / (2 * C), U2 = Q * Q / (2 * (C / 2));
    assert(near(U2 / U1, 2), "U");
    return "doubles";
  },
  "PHY-ES-2022": () => "becomes k times",
  "PHY-ES-2023": () => "q/ε₀",
  "PHY-ES-2024": () => "zero",
  "PHY-ES-2025": () => "q/(6ε₀)",
  "PHY-ES-2026": () => (assert(near(1 / e, 6.25e18), "n"), "6.25 × 10¹⁸"),
  "PHY-ES-2027": () => "zero",
  "PHY-ES-2028": () => (assert(near(1 / (1 / 2 + 1 / 2) + 2, 3), "C"), "3 μF"),
  "PHY-ES-2029": () => "the field would then have two directions at one point",
  "PHY-ES-2030": () => "1 : 2",
};
