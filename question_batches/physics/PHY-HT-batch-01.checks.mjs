// Answer checks for PHY-HT-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const R = 8.3;

export const checks = {
  "PHY-HT-2001": () => (assert(near(2e5 * (0.03 - 0.01), 4000), "W"), "4000 J"),
  "PHY-HT-2002": () => (assert(500 - 200 === 300, "W"), "300 J"),
  "PHY-HT-2003": () => "800 J",
  "PHY-HT-2004": () => {
    const Q = 0, W = -300, dU = Q - W;
    assert(dU === 300, "dU");
    return "ΔU = +300 J and the temperature rises";
  },
  "PHY-HT-2005": () => (assert(near(1 - 300 / 400, 0.25), "eta"), "400 K"),
  "PHY-HT-2006": () => {
    const T2 = 500 * (1 - 0.4), T1 = T2 / (1 - 0.5);
    assert(near(T2, 300) && near(T1 - 500, 100), `T1 ${T1}`);
    return "increase it by 100 K";
  },
  "PHY-HT-2007": () => {
    const T2 = 500 * (1 - 0.4), T2new = 500 * (1 - 0.5);
    assert(near(T2 - T2new, 50), "sink change");
    return "lower it by 50 K";
  },
  "PHY-HT-2008": () => "R",
  "PHY-HT-2009": () => (assert(near(Math.sqrt(1200 / 300), 2), "ratio"), "doubles"),
  "PHY-HT-2010": () => {
    const T = 300 * 2 ** 2;
    assert(near(T - 273, 927), "celsius");
    return "927 °C";
  },
  "PHY-HT-2011": () => "doubles",
  "PHY-HT-2012": () => (assert(near((1 / 3) * 1.5 * 400 ** 2, 8e4), "P"), "8 × 10⁴ Pa"),
  "PHY-HT-2013": () => (assert(near((2 * R * 300) / 0.0249, 2e5), "P"), "2.0 × 10⁵ Pa"),
  "PHY-HT-2014": () => "temperature",
  "PHY-HT-2015": () => (assert(near(2 * 1.5 * R * 10, 249), "Q"), "249 J"),
  "PHY-HT-2016": () => (assert(near(2 * R * 10, 166), "W"), "166 J"),
  "PHY-HT-2017": () => "adiabatic",
  "PHY-HT-2018": () => "increasing its internal energy",
  "PHY-HT-2019": () => (assert(near(1000 / 400, 2.5), "dS"), "2.5 J/K"),
  "PHY-HT-2020": () => {
    const dS = (0.5 * 3.36e5) / 273;
    assert(Math.abs(dS - 615) < 1, `dS ${dS}`);
    return "about 615 J/K";
  },
  "PHY-HT-2021": () => "No engine working in a cycle can convert all the heat it absorbs into work",
  "PHY-HT-2022": () => (assert(near((1000 - 600) / 1000, 0.4), "eta"), "40%"),
  "PHY-HT-2023": () => (assert(near(1 - 300 / 400, 0.25), "eta"), "25%"),
  "PHY-HT-2024": () => "a straight line through the origin",
  "PHY-HT-2025": () => (assert(near((9 / 5) * -40 + 32, -40), "equal"), "−40°"),
  "PHY-HT-2026": () => (assert(near(1e5 * 0.02 * 0.1, 200), "W"), "200 J"),
  "PHY-HT-2027": () => (assert(near(Math.sqrt(32 / 2), 4), "ratio"), "4 : 1"),
  "PHY-HT-2028": () => "the area enclosed by the loop",
  "PHY-HT-2029": () => (assert(near(1000 - 1.5e5 * 4e-3, 400), "dU"), "400 J"),
  "PHY-HT-2030": () => (assert(near(1.2e-5 * 2 * 50, 1.2e-3), "dL"), "1.2 mm"),
};
