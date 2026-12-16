// Answer checks for PHY-FD-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const g = 10;

export const checks = {
  "PHY-FD-2001": () => (assert((4 * 2) / 1 === 8, "v"), "8 m/s"),
  "PHY-FD-2002": () => (assert(1 / 0.5 ** 2 === 4, "v"), "4 times"),
  "PHY-FD-2003": () => (assert(near(0.02 * 3, 0.06), "Q"), "0.06 m³/s"),
  "PHY-FD-2004": () => (assert(Math.sqrt(2 * g * 5) === 10, "v"), "10 m/s"),
  "PHY-FD-2005": () => {
    const v = Math.sqrt(2 * g * 1.8), t = Math.sqrt((2 * 0.8) / g);
    assert(near(v * t, 2.4), `x ${v * t}`);
    return "2.4 m";
  },
  "PHY-FD-2006": () => "F = 6πηrv",
  "PHY-FD-2007": () => (assert(2 ** 2 === 4, "v"), "4v"),
  "PHY-FD-2008": () => (assert(0.5 * 1000 * (16 - 4) === 6000, "dP"), "6000 Pa"),
  "PHY-FD-2009": () => "faster-moving air has lower pressure",
  "PHY-FD-2010": () => (assert(1000 * g * 10 === 1e5, "P"), "1 × 10⁵ Pa"),
  "PHY-FD-2011": () => (assert(near((100 * 0.5) / 0.01, 5000), "F"), "5000 N"),
  "PHY-FD-2012": () => (assert(600 / 1000 === 0.6, "frac"), "0.6"),
  "PHY-FD-2013": () => (assert(near(2 * g - 1000 * 1e-3 * g, 10), "reading"), "10 N"),
  "PHY-FD-2014": () => "streamlines never cross each other",
  "PHY-FD-2015": () => {
    const R = Math.cbrt(8);
    assert(near(R ** 2, 4), "R");
    return "4v";
  },
  "PHY-FD-2016": () => "incompressible and non-viscous, in steady flow",
  "PHY-FD-2017": () => "Pa s",
  "PHY-FD-2018": () => (assert(near(0.01 / (2e-4 * 0.5), 100), "t"), "100 s"),
  "PHY-FD-2019": () => (assert(near(Math.sqrt(0.25), 0.5), "v"), "half"),
  "PHY-FD-2020": () => (assert(near(0.5 * 1.2 * 400, 240), "dP"), "240 Pa"),
};
