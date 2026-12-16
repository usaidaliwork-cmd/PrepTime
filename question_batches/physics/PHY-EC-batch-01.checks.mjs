// Answer checks for PHY-EC-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const NOT = (a) => 1 - a, AND = (a, b) => a & b, OR = (a, b) => a | b, XOR = (a, b) => a ^ b;
const NAND = (a, b) => NOT(AND(a, b)), NOR = (a, b) => NOT(OR(a, b));
const rows = [[0, 0], [0, 1], [1, 0], [1, 1]];
const same = (f, g) => rows.every(([a, b]) => f(a, b) === g(a, b));

export const checks = {
  "PHY-EC-2001": () => (assert(near(100 * 20e-6 + 20e-6, 2.02e-3), "IE"), "2.02 mA"),
  "PHY-EC-2002": () => (assert(near(0.98 / 0.02, 49) && near(49 / 50, 0.98), "beta"), "49"),
  "PHY-EC-2003": () => (assert(near(50 / 51, 50 / (1 + 50)), "alpha"), "50/51"),
  "PHY-EC-2004": () => (assert(-100 / 10 === -10, "gain"), "−10"),
  "PHY-EC-2005": () => (assert(near((1 + 90 / 10) * 0.2, 2), "out"), "2 V"),
  "PHY-EC-2006": () => {
    const v = (-200 / 10) * 0.3;
    assert(near(v, -6) && Math.abs(v) < 12, "out");
    return "−6 V";
  },
  "PHY-EC-2007": () => (assert(near((12 - 6) / 300, 0.02), "Iz"), "20 mA"),
  "PHY-EC-2008": () => {
    const f = (a, b) => NOT(NAND(a, b));
    assert(same(f, AND) && !same(f, OR) && !same(f, NOR) && !same(f, NAND), "AND");
    return "AND";
  },
  "PHY-EC-2009": () => (assert([0, 1].every((a) => NOR(a, a) === NOT(a)), "NOT"), "a NOT gate"),
  "PHY-EC-2010": () => (assert(rows.every(([a, b]) => XOR(a, b) === (a !== b ? 1 : 0)), "xor"), "when the two inputs are different"),
  "PHY-EC-2011": () => (assert(rows.every(([a, b]) => OR(AND(a, b), AND(a, NOT(b))) === a), "simplify"), "A"),
  "PHY-EC-2012": () => (assert(2 * 50 === 100, "ripple"), "100 Hz"),
  "PHY-EC-2013": () => (assert(near((5.7 - 0.7) / 1000, 5e-3), "I"), "5 mA"),
  "PHY-EC-2014": () => "approximately zero",
  "PHY-EC-2015": () => "an n-type semiconductor with electrons as majority carriers",
  "PHY-EC-2016": () => (assert(near((100 * 2) / (1e-6 * 1e-3), 2e11), "Y"), "2 × 10¹¹ Pa"),
  "PHY-EC-2017": () => (assert(near(2 * (1 / 2) ** 2, 0.5), "ratio"), "1 : 2"),
  "PHY-EC-2018": () => (assert(near(0.5 * 100 * 0.002, 0.1), "E"), "0.1 J"),
  "PHY-EC-2019": () => "strain",
  "PHY-EC-2020": () => "180° out of phase",
};
