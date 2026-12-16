// Answer checks for PHY-OE-batch-01.json (run via question_batches/check.mjs).
// Lens/mirror sign convention used here: real-is-positive, 1/f = 1/u + 1/v.
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const deg = (r) => (r * 180) / Math.PI, rad = (d) => (d * Math.PI) / 180;
const image = (f, u) => 1 / (1 / f - 1 / u); // v > 0 real, v < 0 virtual

export const checks = {
  "PHY-OE-2001": () => {
    const v = image(20, 30);
    assert(near(v, 60) && near(v / 30, 2), "lens");
    return "60 cm on the other side, magnification 2 (real, inverted)";
  },
  "PHY-OE-2002": () => (assert(near(image(15, 10), -30), "virtual"), "30 cm, on the same side as the object (virtual)"),
  "PHY-OE-2003": () => (assert(near(image(10, 15), 30), "mirror"), "30 cm in front of the mirror"),
  "PHY-OE-2004": () => (assert(near(1 / (1 / 20 - 1 / 40), 40), "combo"), "40 cm (converging)"),
  "PHY-OE-2005": () => (assert(near(deg(Math.asin(1 / Math.SQRT2)), 45), "C"), "45°"),
  "PHY-OE-2006": () => (assert(near(deg(Math.asin(Math.sin(rad(60)) / Math.sqrt(3))), 30), "r"), "30°"),
  "PHY-OE-2007": () => (assert(near(2 / (4 / 3), 1.5), "depth"), "1.5 m"),
  "PHY-OE-2008": () => (assert(near((500e-9 * 1) / 0.5e-3, 1e-3), "fringe"), "1 mm"),
  "PHY-OE-2009": () => (assert(near((2 / 0.5) / 1, 4), "x4"), "4 times as large"),
  "PHY-OE-2010": () => (assert(near(deg(Math.asin(500e-9 / 1e-6)), 30), "grating"), "30°"),
  "PHY-OE-2011": () => (assert(Math.floor(2e-6 / 600e-9 + 1e-12) === 3, "order"), "3"),
  "PHY-OE-2012": () => (assert(near(Math.cos(rad(60)) ** 2, 0.25), "malus"), "I₀/4"),
  "PHY-OE-2013": () => (assert(near(0.5 * Math.cos(rad(45)) ** 2, 0.25), "two"), "I₀/4"),
  "PHY-OE-2014": () => (assert(100 / 5 === 20 && 100 + 5 === 105, "telescope"), "20 and 105 cm"),
  "PHY-OE-2015": () => (assert(1 + 25 / 5 === 6, "M"), "6"),
  "PHY-OE-2016": () => (assert(near(3e8 / 1.5, 2e8), "v"), "2 × 10⁸ m/s"),
  "PHY-OE-2017": () => (assert(near(600 / (4 / 3), 450), "lambda"), "450 nm, frequency unchanged"),
  "PHY-OE-2018": () => (assert(near(500 / (4 * 1.25), 100), "t"), "100 nm"),
  "PHY-OE-2019": () => (assert(near(3e8 / 100e6, 3), "lambda"), "3 m"),
  "PHY-OE-2020": () => (assert(2 * 10 === 20, "2θ"), "20°"),
};
