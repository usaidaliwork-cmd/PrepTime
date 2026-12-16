// Answer checks for PHY-HT-batch-02.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const c = 4200, L = 3.36e5;

export const checks = {
  "PHY-HT-2031": () => (assert(100 + 273 === 373, "K"), "373 K"),
  "PHY-HT-2032": () => (assert(2 * c * 10 === 84000, "Q"), "84 000 J"),
  "PHY-HT-2033": () => (assert(near((1 * 80 + 3 * 20) / 4, 35), "T"), "35 °C"),
  "PHY-HT-2034": () => (assert(near(0.5 * L, 1.68e5), "Q"), "1.68 × 10⁵ J"),
  "PHY-HT-2035": () => {
    const melt = 0.25 * L, give = 1 * c * 60;
    assert(give > melt, "all melts");
    const T = (give - melt) / (1.25 * c);
    assert(near(T, 32), `T ${T}`);
    return "32 °C";
  },
  "PHY-HT-2036": () => (assert(near(2.5 / 1.5, 5 / 3), "gamma"), "5/3"),
  "PHY-HT-2037": () => (assert(near(1.5 * 1.38e-23 * 300, 6.21e-21), "KE"), "6.21 × 10⁻²¹ J"),
  "PHY-HT-2038": () => (assert(near(3 * 2e-5, 6e-5), "beta"), "6 × 10⁻⁵ K⁻¹"),
  "PHY-HT-2039": () => (assert(near(6e-5 * 1000 * 50, 3), "dV"), "3 cm³"),
  "PHY-HT-2040": () => (assert(near(8 ** (5 / 3), 32), "P ratio"), "32"),
  "PHY-HT-2041": () => {
    const T = 300 * 8 ** (2 / 3);
    assert(near(T, 1200) && near((300 * 32) / 8, 1200), `T ${T}`);
    return "1200 K";
  },
  "PHY-HT-2042": () => (assert(600 / 200 === 3, "COP"), "3"),
  "PHY-HT-2043": () => (assert(250 / (300 - 250) === 5, "COP"), "5"),
  "PHY-HT-2044": () => {
    const Q1 = 500 / 0.25;
    assert(near(Q1 - 500, 1500), "Q2");
    return "1500 J";
  },
  "PHY-HT-2045": () => (assert(500 - 300 === 200, "W"), "200 J"),
  "PHY-HT-2046": () => (assert(near(1 / 2.5, 2 / 5), "W/Q"), "2/5"),
  "PHY-HT-2047": () => (assert(near(2.5 / 3.5, 5 / 7), "dU/Q"), "5/7"),
  "PHY-HT-2048": () => "5R/2",
  "PHY-HT-2049": () => "−273 °C",
  "PHY-HT-2050": () => (assert((9 / 5) * 40 + 32 === 104, "F"), "104 °F"),
  "PHY-HT-2051": () => {
    const T = Math.sqrt(800 * 200);
    assert(near(1 - T / 800, 1 - 200 / T) && T === 400, "T");
    return "400 K";
  },
  "PHY-HT-2052": () => {
    const T = 500, Q1 = 800, Q2 = T, Q3 = 200;
    assert(Q1 - Q2 === Q2 - Q3, "equal work");
    return "500 K";
  },
  "PHY-HT-2053": () => (assert(near((300 * 400) / 300, 400), "V"), "400 cm³"),
  "PHY-HT-2054": () => (assert((327 + 273) / (27 + 273) === 2, "P"), "2 times"),
  "PHY-HT-2055": () => "A and B are at the same temperature",
  "PHY-HT-2056": () => (assert(2100 / (0.5 * 10) === 420, "c"), "420 J kg⁻¹ K⁻¹"),
  "PHY-HT-2057": () => (assert((2 * c * 50) / 1000 === 420, "t"), "7 minutes"),
  "PHY-HT-2058": () => (assert(200 ** 2 / (2 * 125) === 160, "dT"), "160 °C"),
  "PHY-HT-2059": () => (assert(near((10 * 42) / c, 0.1), "dT"), "0.1 °C"),
  "PHY-HT-2060": () => (assert(1.5 * 300 - 273 === 177, "T"), "177 °C"),
};
