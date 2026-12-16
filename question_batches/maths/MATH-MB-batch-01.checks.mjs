// Answer checks for MATH-MB-batch-01.json (run via question_batches/check.mjs).
const near = (a, b) => Math.abs(a - b) < 1e-9;
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

export const checks = {
  "MATH-MB-2001": () => (assert(near(0.15 * 240, 36), "pct"), "$36$"),
  "MATH-MB-2002": () => (assert(near((2 ** 3) ** 2 / 2 ** 4, 4), "idx"), "$4$"),
  "MATH-MB-2003": () => (assert(near(Math.sqrt(50) + Math.sqrt(18), 8 * Math.SQRT2), "surd"), "$8\\sqrt2$"),
  "MATH-MB-2004": () => (assert(near(1 / (Math.sqrt(3) - Math.sqrt(2)), Math.sqrt(3) + Math.sqrt(2)), "rat"), "$\\sqrt3+\\sqrt2$"),
  "MATH-MB-2005": () => (assert(near(Math.log10(1000), 3), "log"), "$3$"),
  "MATH-MB-2006": () => (assert(near(Math.log2(8) + Math.log(9) / Math.log(3), 5), "log"), "$5$"),
  "MATH-MB-2007": () => (assert(near(3 * 0.301, 0.903), "log"), "$0.9030$"),
  "MATH-MB-2008": () => {
    for (const x of [-3, 0, 1.5, 7]) assert(near(x * x - 5 * x + 6, (x - 2) * (x - 3)), "factor");
    return "$(x-2)(x-3)$";
  },
  "MATH-MB-2009": () => (assert(2 * 3 + 1 === 7 && 3 - 1 === 2, "solve"), "$x=3,\\ y=1$"),
  "MATH-MB-2010": () => (assert((4 + 8 + 10 + 14) / 4 === 9, "mean"), "$9$"),
  "MATH-MB-2011": () => (assert((120 / 8) * 5 === 75, "ratio"), "Rs 75"),
  "MATH-MB-2012": () => (assert(near(100 * 1.2 * 0.8, 96), "pct"), "a $4\\%$ decrease"),
  "MATH-MB-2013": () => (assert(3 + 4 === 7 && 3 * 4 === 12 && 9 + 16 === 25, "ab"), "$25$"),
  "MATH-MB-2014": () => {
    const x = (3 + Math.sqrt(5)) / 2;
    assert(near(x + 1 / x, 3) && near(x * x + 1 / (x * x), 7), "x");
    return "$7$";
  },
  "MATH-MB-2015": () => (assert(near(Math.hypot(6, 8), 10), "pyth"), "$10$ cm"),
  "MATH-MB-2016": () => (assert((6 - 2) * 180 === 720, "angles"), "$720^\\circ$"),
  "MATH-MB-2017": () => (assert(0.5 * 10 * 6 === 30, "area"), "$30$ cm$^2$"),
  "MATH-MB-2018": () => (assert(near((22 / 7) * 49, 154), "area"), "$154$ cm$^2$"),
  "MATH-MB-2019": () => (assert(2 ** 3 + 3 ** 3 === 35 && 2 + 3 === 5 && 2 * 3 === 6, "cubes"), "$35$"),
  "MATH-MB-2020": () => {
    for (const x of [0, 2, 10]) assert(near((x * x - 9) / (x + 3), x - 3), "simplify");
    return "$x-3$";
  },
  "MATH-MB-2021": () => (assert(near(3.45e-4, 0.000345), "sci"), "$3.45\\times10^{-4}$"),
  "MATH-MB-2022": () => (assert((5000 * 8 * 3) / 100 === 1200, "SI"), "Rs 1200"),
  "MATH-MB-2023": () => (assert(2 ** (4 + 1) === 32, "exp"), "$x=4$"),
  "MATH-MB-2024": () => {
    assert(Math.abs(2 * 4 - 3) === 5 && Math.abs(2 * -1 - 3) === 5, "roots");
    return "$3$";
  },
  "MATH-MB-2025": () => (assert(360 / 8 === 45, "ext"), "$45^\\circ$"),
  "MATH-MB-2026": () => (assert(gcd(36, 48) === 12, "hcf"), "$12$"),
  "MATH-MB-2027": () => (assert((6 * 8) / gcd(6, 8) === 24, "lcm"), "$24$"),
  "MATH-MB-2028": () => (assert(8 - 8 + 2 - 5 === -3, "rem"), "$-3$"),
  "MATH-MB-2029": () => (assert(3 * 3.9 - 4 < 8 && !(3 * 4.1 - 4 < 8), "ineq"), "$x<4$"),
  "MATH-MB-2030": () => {
    const a = Math.log(5) / Math.log(3), b = Math.log(2) / Math.log(3);
    assert(near(3 ** (2 * a - b), 12.5), "pow");
    return "$\\dfrac{25}{2}$";
  },
};
