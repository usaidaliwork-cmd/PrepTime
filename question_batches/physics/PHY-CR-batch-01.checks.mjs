// Answer checks for PHY-CR-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const g = 10;

export const checks = {
  "PHY-CR-2001": () => "6π rad",
  "PHY-CR-2002": () => (assert(near(0.5 * 4, 2), "s"), "2 m"),
  "PHY-CR-2003": () => (assert(near(0.5 * 2 * 25, 25), "theta"), "25 rad"),
  "PHY-CR-2004": () => {
    const alpha = -20 / 4, theta = 20 * 4 + 0.5 * alpha * 16;
    assert(near(theta, 40), `theta ${theta}`);
    return "40 rad";
  },
  "PHY-CR-2005": () => (assert(near(0.2 * 10, 2), "at"), "2 m/s²"),
  "PHY-CR-2006": () => (assert(near(Math.hypot(2 ** 2 * 1, 3 * 1), 5), "a"), "5 m/s²"),
  "PHY-CR-2007": () => (assert(near(0.5 * 2 * 9, 9), "KE"), "9 J"),
  "PHY-CR-2008": () => (assert(near(2 * 0.25, 0.5), "I"), "0.5 kg·m²"),
  "PHY-CR-2009": () => (assert(near(0.5 * 4 * 0.25, 0.5), "I"), "0.5 kg·m²"),
  "PHY-CR-2010": () => {
    const m = 1, v = 1, r = 1, rot = 0.5 * (0.5 * m * r * r) * (v / r) ** 2, tr = 0.5 * m * v * v;
    assert(near(rot / (rot + tr), 1 / 3), "fraction");
    return "1/3";
  },
  "PHY-CR-2011": () => {
    const m = 2, v = 3, r = 0.7;
    const ke = 0.5 * m * v * v + 0.5 * m * r * r * (v / r) ** 2;
    assert(near(ke, 18), `ke ${ke}`);
    return "18 J";
  },
  "PHY-CR-2012": () => {
    // v^2 = 2gh / (1 + k), k = I/(mr^2): smallest k is fastest
    const k = { sphere: 0.4, disc: 0.5, hoop: 1 };
    assert(k.sphere < k.disc && k.disc < k.hoop, "order");
    return "the solid sphere";
  },
  "PHY-CR-2013": () => (assert(near(Math.sqrt((2 * g * 1.2) / 1.5), 4), "v"), "4 m/s"),
  "PHY-CR-2014": () => (assert(near(0.2 * 5 * 2, 2), "L"), "2 kg·m²/s"),
  "PHY-CR-2015": () => "2",
  "PHY-CR-2016": () => (assert(near((10 - 2) / 4, 2), "tau"), "2 N·m"),
  "PHY-CR-2017": () => (assert(near(Math.sqrt(g * 0.9), 3), "v"), "3 m/s"),
  "PHY-CR-2018": () => (assert(near(0.5 * g + (0.5 * 16) / 1, 13), "T"), "13 N"),
  "PHY-CR-2019": () => (assert(near(Math.sqrt(g * 6.4e6), 8000), "v"), "8 km/s"),
  "PHY-CR-2020": () => (assert(near(4 ** 1.5, 8), "T"), "8 times"),
  "PHY-CR-2021": () => (assert(near(1 / Math.sqrt(4), 0.5), "v"), "v/2"),
  "PHY-CR-2022": () => "24 hours",
  "PHY-CR-2023": () => "she and the spacecraft fall freely towards the Earth with the same acceleration",
  "PHY-CR-2024": () => (assert(near(Math.sqrt(g / 250), 0.2), "omega"), "0.2 rad/s"),
  "PHY-CR-2025": () => (assert(near((1000 * 400) / 50, 8000), "F"), "8000 N"),
  "PHY-CR-2026": () => (assert(near((Math.atan(400 / (40 * g)) * 180) / Math.PI, 45), "angle"), "45°"),
  "PHY-CR-2027": () => "speed",
  "PHY-CR-2028": () => "zero",
  "PHY-CR-2029": () => (assert(near(1 / (120 / 60), 0.5), "T"), "0.5 s"),
  "PHY-CR-2030": () => {
    const w = (2 * 10) / 4, lost = 0.5 * 2 * 100 - 0.5 * 4 * w * w;
    assert(near(lost, 50), `lost ${lost}`);
    return "50 J";
  },
};
