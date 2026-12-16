// Answer checks for PHY-WE-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const g = 10;

export const checks = {
  "PHY-WE-2001": () => (assert(near(50 * 10 * Math.cos(Math.PI / 3), 250), "W"), "250 J"),
  "PHY-WE-2002": () => (assert(near((0.5 * 2 * 100) / 5, 20), "f"), "20 N"),
  "PHY-WE-2003": () => (assert(near(20 * (72 / 36) ** 2, 80), "d"), "80 m"),
  "PHY-WE-2004": () => (assert(near(Math.sqrt(2 * g * (20 - 15)), 10), "v"), "10 m/s"),
  "PHY-WE-2005": () => {
    const h = 40 / 2;
    assert(near(g * h, g * (40 - h)), "KE=PE");
    return "20 m";
  },
  "PHY-WE-2006": () => (assert((60 * g * 5) / 10 === 300, "P"), "300 W"),
  "PHY-WE-2007": () => (assert(30000 / 20 === 1500, "F"), "1500 N"),
  "PHY-WE-2008": () => (assert((600 * g * 10) / 60 === 1000, "P"), "1000 W"),
  "PHY-WE-2009": () => (assert(near((40 * g * 6) / 5 / 0.8, 600), "in"), "600 W"),
  "PHY-WE-2010": () => (assert(near(1.5 ** 2 - 1, 1.25), "KE"), "125%"),
  "PHY-WE-2011": () => {
    const m = 400 / 200, v = 20 / m;
    assert(near(0.5 * m * v * v, 100), "m");
    return "2 kg";
  },
  "PHY-WE-2012": () => (assert(near(Math.sqrt((200 * 0.1 ** 2) / 0.5), 2), "v"), "2 m/s"),
  "PHY-WE-2013": () => (assert(near(2 * g * 5 * Math.cos(Math.PI / 2), 0), "W"), "0 J"),
  "PHY-WE-2014": () => (assert(5 * g * 4 - 0.5 * 5 * 36 === 110, "loss"), "110 J"),
  "PHY-WE-2015": () => (assert(0.5 * 4 * 20 + 2 * 20 === 80, "area"), "80 J"),
  "PHY-WE-2016": () => (assert(near(2 * g * 2, 40), "v²"), "√40 m/s ≈ 6.3 m/s"),
  "PHY-WE-2017": () => (assert(near(2 * 3 * 3.6e6, 2.16e7), "E"), "6 kWh = 2.16 × 10⁷ J"),
  "PHY-WE-2018": () => (assert(4 * g * (2 / 2) === 40, "W"), "40 J"),
  "PHY-WE-2019": () => (assert(near(1000 * g * (1 / 20) * 10, 5000), "P"), "5 kW"),
  "PHY-WE-2020": () => "it depends only on the start and end heights, not the path",
};
