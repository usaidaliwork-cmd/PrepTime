// Answer checks for PHY-KN-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const g = 10, rad = (d) => (d * Math.PI) / 180, kmh = (v) => (v * 5) / 18;

export const checks = {
  "PHY-KN-2001": () => (assert(20 / 4 === 5, "t"), "5 s"),
  "PHY-KN-2002": () => (assert(400 / 8 === 50, "s"), "50 m"),
  "PHY-KN-2003": () => (assert(Math.sqrt((2 * 80) / g) === 4, "t"), "4 s"),
  "PHY-KN-2004": () => (assert(Math.sqrt(2 * g * 80) === 40, "v"), "40 m/s"),
  "PHY-KN-2005": () => (assert(900 / (2 * g) === 45, "H"), "45 m"),
  "PHY-KN-2006": () => (assert((2 * 30) / g === 6, "T"), "6 s"),
  "PHY-KN-2007": () => (assert(0.5 * g * 9 - 0.5 * g * 4 === 25, "s3"), "25 m"),
  "PHY-KN-2008": () => {
    const s = (t) => t * t;
    assert(s(1) - s(0) === 1 && s(2) - s(1) === 3 && s(3) - s(2) === 5, "ratio");
    return "1 : 3 : 5";
  },
  "PHY-KN-2009": () => "45°",
  "PHY-KN-2010": () => (assert(near((20 * Math.sin(rad(30))) ** 2 / (2 * g), 5), "H"), "5 m"),
  "PHY-KN-2011": () => (assert(near((400 * Math.sin(rad(60))) / g, 20 * Math.sqrt(3)), "R"), "20√3 m"),
  "PHY-KN-2012": () => (assert(near((2 * 20 * Math.sin(rad(30))) / g, 2), "T"), "2 s"),
  "PHY-KN-2013": () => (assert(near(Math.sin(rad(50)), Math.sin(rad(130))), "R equal"), "65°"),
  "PHY-KN-2014": () => {
    const t = Math.sqrt((2 * 45) / g);
    assert(t === 3 && 10 * t === 30, "x");
    return "30 m";
  },
  "PHY-KN-2015": () => (assert(near(20 * Math.cos(rad(60)), 10), "vx"), "10 m/s"),
  "PHY-KN-2016": () => (assert(120 / (60 / 30 + 60 / 60) === 40, "avg"), "40 km/h"),
  "PHY-KN-2017": () => (assert(0.5 * 10 * 20 === 100, "area"), "100 m"),
  "PHY-KN-2018": () => "acceleration",
  "PHY-KN-2019": () => "velocity",
  "PHY-KN-2020": () => (assert(60 - 40 === 20, "rel"), "20 km/h"),
  "PHY-KN-2021": () => (assert(near(350 / (kmh(72) + kmh(54)), 10), "t"), "10 s"),
  "PHY-KN-2022": () => (assert((300 + 100) / 20 === 20, "t"), "20 s"),
  "PHY-KN-2023": () => {
    const a = (20 - 10) / 2, u = 10 - 1.5 * a;
    assert(a === 5 && near(u + 3.5 * a, 20), "a");
    return "5 m/s²";
  },
  "PHY-KN-2024": () => (assert((2 ** 2 * 400) / 8 / (400 / 8) === 4, "s ratio"), "it becomes 4 times"),
  "PHY-KN-2025": () => (assert(near(Math.atan(10 / 10), rad(45)), "angle"), "45° forward"),
  "PHY-KN-2026": () => (assert(Math.hypot(4, 3) === 5, "v"), "5 m/s"),
  "PHY-KN-2027": () => (assert((100 / 5) * 3 === 60, "drift"), "60 m"),
  "PHY-KN-2028": () => "m s⁻²",
  "PHY-KN-2029": () => (assert(near((kmh(72) - kmh(36)) / 5, 2), "a"), "2 m/s²"),
  "PHY-KN-2030": () => "zero velocity, acceleration g downward",
};
