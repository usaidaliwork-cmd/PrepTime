// Answer checks for PHY-ME-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1e-30, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const PI = Math.PI, mu0 = 4 * PI * 1e-7;

export const checks = {
  "PHY-ME-2001": () => (assert(near(1.6e-19 * 2e6 * 0.5, 1.6e-13), "F"), "1.6 × 10⁻¹³ N"),
  "PHY-ME-2002": () => (assert(near((4 / 2) / (1 / 1), 2), "r"), "2 : 1"),
  "PHY-ME-2003": () => (assert(near(Math.sqrt(4), 2), "r"), "2 times larger"),
  "PHY-ME-2004": () => {
    const T = (v) => (2 * PI * (v / 1)) / v; // r ∝ v
    assert(near(T(2), T(1)), "T");
    return "stays the same";
  },
  "PHY-ME-2005": () => (assert(near(2e4 / 0.1, 2e5), "v"), "2 × 10⁵ m/s"),
  "PHY-ME-2006": () => (assert(near(0.2 * 4 * 0.5 * Math.sin(PI / 6), 0.2), "F"), "0.2 N"),
  "PHY-ME-2007": () => (assert(near(mu0 * (1000 / 0.5) * 2, 1.6 * PI * 1e-3), "B"), "1.6π × 10⁻³ T"),
  "PHY-ME-2008": () => (assert(near((mu0 * 10) / (2 * PI * 0.02), 1e-4), "B"), "1 × 10⁻⁴ T"),
  "PHY-ME-2009": () => (assert(near((mu0 * 5 * 10) / (2 * PI * 0.1), 1e-4), "F/L"), "1 × 10⁻⁴ N/m, attractive"),
  "PHY-ME-2010": () => (assert(near(50 * 2 * 0.02 * 0.5, 1), "tau"), "1 N m"),
  "PHY-ME-2011": () => (assert(near((100 * (0.05 - 0.01)) / 0.2, 20), "emf"), "20 V"),
  "PHY-ME-2012": () => (assert(near(0.3 * 0.5 * 4, 0.6), "emf"), "0.6 V"),
  "PHY-ME-2013": () => (assert(near(0.3 * ((0.3 * 0.5 * 4) / 0.2) * 0.5, 0.45), "F"), "0.45 N"),
  "PHY-ME-2014": () => (assert(near((0.2 * 4) / 0.1, 8), "emf"), "8 V"),
  "PHY-ME-2015": () => (assert(near(0.5 * 0.5 * 16, 4), "U"), "4 J"),
  "PHY-ME-2016": () => (assert(near(100 * 0.01 * 0.2 * 50, 10), "emf"), "10 V"),
  "PHY-ME-2017": () => "a north pole, opposing the approach",
  "PHY-ME-2018": () => (assert(near(0.05 * 200, 10), "emf"), "10 V"),
  "PHY-ME-2019": () => {
    const S = (0.001 * 50) / 0.999;
    assert(Math.abs(S - 0.05) < 0.001, "shunt");
    return "≈ 0.05 Ω in parallel";
  },
  "PHY-ME-2020": () => (assert(10 / 0.001 - 50 === 9950, "series"), "9950 Ω in series"),
};
