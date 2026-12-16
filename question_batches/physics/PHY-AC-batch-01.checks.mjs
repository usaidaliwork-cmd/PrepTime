// Answer checks for PHY-AC-batch-01.json (run via question_batches/check.mjs).
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const PI = Math.PI;

export const checks = {
  "PHY-AC-2001": () => (assert(near(220 * Math.SQRT2, 311.127, 1e-4), "peak"), "220√2 V ≈ 311 V"),
  "PHY-AC-2002": () => (assert(near(100 * Math.sin(100 * PI / 600), 50), "v"), "50 V"),
  "PHY-AC-2003": () => (assert(near((100 * PI) / (2 * PI), 50), "f"), "50 Hz and 5/√2 A"),
  "PHY-AC-2004": () => (assert(near(2 * PI * 50 * 0.1, 10 * PI), "XL"), "10π Ω ≈ 31.4 Ω"),
  "PHY-AC-2005": () => (assert(near(1 / (2 * PI * (500 / PI) * 100e-6), 10), "XC"), "10 Ω"),
  "PHY-AC-2006": () => {
    const I = (f) => 1 / (1 / (2 * PI * f * 1e-6));
    assert(near(I(100) / I(50), 2), "x2");
    return "it doubles";
  },
  "PHY-AC-2007": () => (assert(near(100 / Math.hypot(30, 40), 2), "I"), "2 A"),
  "PHY-AC-2008": () => (assert(near((Math.atan(40 / 30) * 180) / PI, 53.13, 1e-3), "phi"), "53° (tan φ = 4/3)"),
  "PHY-AC-2009": () => (assert(near(100 * (100 / 50) * (30 / 50), 120) && near(2 ** 2 * 30, 120), "P"), "120 W"),
  "PHY-AC-2010": () => (assert(near(Math.cos(PI / 2), 0), "P"), "zero"),
  "PHY-AC-2011": () => (assert(near(1 / Math.sqrt(1e-3 * 1e-6), 31622.7766, 1e-6), "w"), "3.16 × 10⁴ rad/s"),
  "PHY-AC-2012": () => "the impedance equals R and the current is largest",
  "PHY-AC-2013": () => (assert(near(1 / Math.sqrt(4), 0.5), "f"), "it halves"),
  "PHY-AC-2014": () => (assert(near(Math.hypot(8, 10 - 4), 10), "Z"), "10 Ω"),
  "PHY-AC-2015": () => (assert((240 * 50) / 200 === 60, "Vs"), "60 V"),
  "PHY-AC-2016": () => (assert(near(24 / 240, 0.1), "Ip"), "0.1 A"),
  "PHY-AC-2017": () => (assert(near((100 * 8) / (200 * 5), 0.8), "eff"), "80%"),
  "PHY-AC-2018": () => (assert(near((1 / 10) ** 2, 0.01), "loss"), "it becomes 1/100"),
  "PHY-AC-2019": () => {
    let s = 0;
    const n = 10000;
    for (let i = 0; i < n; i++) s += Math.sin((2 * PI * (i + 0.5)) / n);
    assert(Math.abs(s / n) < 1e-9, "avg");
    return "zero";
  },
  "PHY-AC-2020": () => "its reactance 1/(2πfC) is infinite at f = 0 and finite for AC",
};
