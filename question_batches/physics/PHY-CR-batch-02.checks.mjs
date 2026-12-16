// Answer checks for PHY-CR-batch-02.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const g = 10, PI = Math.PI;

export const checks = {
  "PHY-CR-2031": () => (assert(near((2 * PI) / 60, PI / 30), "w"), "π/30 rad/s"),
  "PHY-CR-2032": () => (assert(near(2 * PI * 5, 10 * PI), "w"), "10π rad/s"),
  "PHY-CR-2033": () => (assert(0.5 * 20 === 10, "v"), "10 m/s"),
  "PHY-CR-2034": () => (assert(100 / 5 === 20, "a"), "20 m/s²"),
  "PHY-CR-2035": () => (assert(Math.sqrt(0.5 * g * 80) === 20, "v"), "20 m/s"),
  "PHY-CR-2036": () => (assert((0.5 * 16) / 1 === 8, "T"), "8 N"),
  "PHY-CR-2037": () => (assert(Math.sqrt((32 * 1) / 0.5) === 8, "v"), "8 m/s"),
  "PHY-CR-2038": () => (assert(2 ** 2 / 0.5 === 8, "F"), "8 times"),
  "PHY-CR-2039": () => (assert(0.5 * 20 === 10, "tau"), "10 N m"),
  "PHY-CR-2040": () => (assert(near(0.5 * 20 * Math.sin(PI / 6), 5), "tau"), "5 N m"),
  "PHY-CR-2041": () => (assert(near(1 / 12 + 1 / 4, 1 / 3), "I"), "ML²/3"),
  "PHY-CR-2042": () => (assert(near(0.5 * 2 * 0.25 + 2 * 0.25, 0.75), "I"), "0.75 kg m²"),
  "PHY-CR-2043": () => {
    const I = 4, w = 3, L = I * w;
    assert(near(L / (I / 2), 2 * w), "w");
    return "doubles";
  },
  "PHY-CR-2044": () => {
    const I = 4, w = 3, KE1 = 0.5 * I * w * w, KE2 = 0.5 * (I / 2) * (2 * w) ** 2;
    assert(near(KE2 / KE1, 2), "KE");
    return "doubles";
  },
  "PHY-CR-2045": () => (assert(10 / 2 === 5, "alpha"), "5 rad/s²"),
  "PHY-CR-2046": () => (assert(0.5 * 20 === 10, "L"), "10 kg m²/s"),
  "PHY-CR-2047": () => (assert(near(Math.SQRT2 * 8, 11.31, 1e-2), "ve"), "about 11.2 km/s"),
  "PHY-CR-2048": () => "at the point nearest the Sun",
  "PHY-CR-2049": () => "a pseudo force seen only in the rotating frame of the car",
  "PHY-CR-2050": () => (assert(0.5 * 2 * 16 + 0.25 * 2 * 16 === 24, "KE"), "24 J"),
  "PHY-CR-2051": () => (assert(near(0.2 / 0.7, 2 / 7), "frac"), "2/7"),
  "PHY-CR-2052": () => (assert(near(10 * 2 * PI, 20 * PI), "theta"), "20π rad"),
  "PHY-CR-2053": () => (assert(near(2 * PI * (300 / 60), 10 * PI), "w"), "10π rad/s"),
  "PHY-CR-2054": () => {
    const alpha = -20 / 10, theta = 20 * 10 + 0.5 * alpha * 100;
    assert(theta === 100, "theta");
    return "100 rad";
  },
  "PHY-CR-2055": () => (assert(Math.sqrt(g * 40) === 20, "v"), "20 m/s"),
  "PHY-CR-2056": () => (assert(1000 * (g + 100 / 50) === 12000, "N"), "12 000 N"),
  "PHY-CR-2057": () => "kg m² s⁻¹",
  "PHY-CR-2058": () => "its mass and how the mass is spread about the axis",
  "PHY-CR-2059": () => (assert(near((1 / 2) ** 2, 1 / 4), "g"), "g/4"),
  "PHY-CR-2060": () => (assert(near(1 - 0.5, 0.5), "g"), "g/2"),
};
