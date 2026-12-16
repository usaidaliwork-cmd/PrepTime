// Answer checks for PHY-DY-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const g = 10;

export const checks = {
  "PHY-DY-2001": () => (assert(5 * 2 === 10, "F"), "10 N"),
  "PHY-DY-2002": () => (assert(2 * 5 === 10, "p"), "10 kg m/s"),
  "PHY-DY-2003": () => (assert(near(50 * 0.2, 10), "J"), "10 N s"),
  "PHY-DY-2004": () => (assert(near(Math.abs(0.2 * -20 - 0.2 * 20), 8), "dp"), "8 kg m/s"),
  "PHY-DY-2005": () => (assert(60 * (g + 2) === 720, "N"), "720 N"),
  "PHY-DY-2006": () => (assert((500 - 400) / 50 === 2, "a"), "accelerating downward at 2 m/s²"),
  "PHY-DY-2007": () => (assert(2 * (10 / 5) === 4, "contact"), "4 N"),
  "PHY-DY-2008": () => (assert(((3 - 2) * g) / 5 === 2, "a"), "2 m/s²"),
  "PHY-DY-2009": () => {
    const a = 2, T = 2 * g + 2 * a;
    assert(T === 24 && 3 * g - T === 3 * a && near((2 * 3 * 2 * g) / 5, 24), "T");
    return "24 N";
  },
  "PHY-DY-2010": () => (assert(near(0.3 * 10 * g, 30), "f"), "30 N"),
  "PHY-DY-2011": () => (assert(near((50 - 0.3 * 100) / 10, 2), "a"), "2 m/s²"),
  "PHY-DY-2012": () => (assert(near(g * Math.sin(Math.PI / 6), 5), "a"), "5 m/s²"),
  "PHY-DY-2013": () => (assert(near(Math.tan(Math.PI / 6), 1 / Math.sqrt(3)), "mu"), "1/√3"),
  "PHY-DY-2014": () => (assert(near((0.02 * 400) / 4, 2), "V"), "2 m/s"),
  "PHY-DY-2015": () => (assert((2 * 6) / 3 === 4, "v"), "4 m/s"),
  "PHY-DY-2016": () => (assert(0.5 * 2 * 36 - 0.5 * 3 * 16 === 12, "loss"), "12 J"),
  "PHY-DY-2017": () => {
    // elastic, equal masses: v1' = 0, v2' = v satisfies both conservation laws
    const v = 3;
    assert(1 * v === 0 + 1 * v && 0.5 * v * v === 0 + 0.5 * v * v, "elastic");
    return "the first ball stops and the second moves at v";
  },
  "PHY-DY-2018": () => "they act on different bodies",
  "PHY-DY-2019": () => "mass",
  "PHY-DY-2020": () => (assert(0.5 * 4 * 10 === 20, "area"), "20 N s"),
  "PHY-DY-2021": () => (assert(Math.sqrt(2 * 2 * 100) === 20, "p"), "20 kg m/s"),
  "PHY-DY-2022": () => (assert(near(Math.sqrt(2 * 1 * 50) / Math.sqrt(2 * 4 * 50), 0.5), "ratio"), "1 : 2"),
  "PHY-DY-2023": () => (assert(near(100 / 2 / 1 / (100 / 2 / 4), 4), "ratio"), "4 : 1"),
  "PHY-DY-2024": () => "conservation of momentum",
  "PHY-DY-2025": () => (assert((4 * 3) / 2 === 6, "v"), "6 m/s"),
  "PHY-DY-2026": () => (assert((1 * 10) / 2 === 5, "v"), "5 m/s in the opposite direction"),
  "PHY-DY-2027": () => (assert(2 * 10 === 20, "F"), "20 N"),
  "PHY-DY-2028": () => "zero",
  "PHY-DY-2029": () => "impulse",
  "PHY-DY-2030": () => (assert((1 * g) / 5 === 2, "a"), "2 m/s²"),
};
