// Answer checks for PHY-HT-batch-03.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const R = 8.3;

export const checks = {
  "PHY-HT-2061": () => (assert(near((400 * 2e-4 * 100) / 0.5, 16), "Q/t"), "16 W"),
  "PHY-HT-2062": () => (assert(near(2 ** 2 / 2, 2), "rate"), "2 times as large"),
  "PHY-HT-2063": () => {
    const T = 180 / 3;
    assert(near(1 * (T - 0), 2 * (90 - T)), "junction");
    return "60 °C";
  },
  "PHY-HT-2064": () => (assert(2 ** 4 === 16, "T4"), "16"),
  "PHY-HT-2065": () => (assert(near((600 / 300) ** 4, 16), "T4"), "16"),
  "PHY-HT-2066": () => (assert(near(500 / 2, 250), "wien"), "250 nm"),
  "PHY-HT-2067": () => {
    const t = (5 * (75 - 20)) / (65 - 20);
    assert(Math.abs(t - 6.1) < 0.05, `t ${t}`);
    return "about 6.1 min";
  },
  "PHY-HT-2068": () => (assert(near(1.2e-5 * 10 * 50, 6e-3), "dL"), "6 mm"),
  "PHY-HT-2069": () => {
    const a = 1e-5, dT = 10;
    assert(Math.abs(((1 + a * dT) ** 2 - 1) / dT - 2 * a) < 1e-8 && Math.abs(((1 + a * dT) ** 3 - 1) / dT - 3 * a) < 1e-8, "coeffs");
    return "2α and 3α";
  },
  "PHY-HT-2070": () => "gets larger",
  "PHY-HT-2071": () => "4 °C",
  "PHY-HT-2072": () => "brass is on the outside of the curve",
  "PHY-HT-2073": () => (assert(near(Math.sqrt(32 / 2), 4), "ratio"), "4 : 1"),
  "PHY-HT-2074": () => (assert(300 * 4 - 273 === 927, "T"), "927 °C"),
  "PHY-HT-2075": () => (assert(near(3.5 / 2.5, 1.4), "gamma"), "7/5 = 1.4"),
  "PHY-HT-2076": () => "R",
  "PHY-HT-2077": () => (assert(near(200e3 * 3e-3, 600), "area"), "600 J"),
  "PHY-HT-2078": () => "it stays the same",
  "PHY-HT-2079": () => (assert(Math.abs(3.36e5 / 273 - 1230.8) < 1, "dS"), "about 1230 J/K"),
  "PHY-HT-2080": () => (assert(near(300 / (300 - 270), 10), "COP"), "10"),
  "PHY-HT-2081": () => (assert(near(2 * R * 100, 1660), "W"), "1660 J"),
  "PHY-HT-2082": () => (assert(near(2 * 1.5 * R * 50, 1245), "Q"), "1245 J"),
  "PHY-HT-2083": () => "the higher pressure raises the boiling point of water",
  "PHY-HT-2084": () => "dull black",
  "PHY-HT-2085": () => (assert(near(1.5 * R * 300, 3735), "KE"), "3735 J"),
  "PHY-HT-2086": () => "trapped air is a poor conductor of heat",
};
