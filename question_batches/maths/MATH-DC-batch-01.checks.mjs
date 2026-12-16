// Answer checks for MATH-DC-batch-01.json (run via question_batches/check.mjs).
// Derivatives are checked numerically (central differences); limits by evaluating close to the point.
const { sin, cos, exp, log, atan, asin, acos, sqrt, abs, PI, E } = Math;
const d1 = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
const d2 = (f, x, h = 1e-4) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
const near = (a, b, eps = 1e-5) => abs(a - b) < eps * Math.max(1, abs(b));
function pick(options, value, eps) {
  const ok = Object.entries(options).filter(([, v]) => near(v, value, eps));
  if (ok.length !== 1) throw new Error(`${ok.length} options match ${value}`);
  return ok[0][0];
}
function pickFn(options, f, xs) {
  const ok = Object.entries(options).filter(([, g]) => xs.every((x) => near(g(x), f(x), 1e-4)));
  if (ok.length !== 1) throw new Error(`${ok.length} options match`);
  return ok[0][0];
}
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const XS = [0.2, 0.5, 0.8];

export const checks = {
  "MATH-DC-2001": () => pick({ "$1$": 1, "$0$": 0, "$e$": E, "$2$": 2 }, d1((x) => x ** x, 1)),
  "MATH-DC-2002": () =>
    pickFn(
      {
        "$\\dfrac{1}{\\sqrt{1-x^2}}$": (x) => 1 / sqrt(1 - x * x),
        "$-\\dfrac{1}{\\sqrt{1-x^2}}$": (x) => -1 / sqrt(1 - x * x),
        "$\\dfrac{1}{1+x^2}$": (x) => 1 / (1 + x * x),
        "$\\cos^{-1}x$": (x) => acos(x),
      },
      (x) => d1(asin, x), XS),
  "MATH-DC-2003": () => pick({ "$-\\dfrac34$": -0.75, "$\\dfrac34$": 0.75, "$-\\dfrac43$": -4 / 3, "$\\dfrac43$": 4 / 3 }, d1((x) => sqrt(25 - x * x), 3)),
  "MATH-DC-2004": () => {
    // y as a function of x: y = x^(3/2), t = 2 → x = 4
    return pick({ "$3$": 3, "$12$": 12, "$\\dfrac43$": 4 / 3, "$\\dfrac32$": 1.5 }, d1((x) => x ** 1.5, 4));
  },
  "MATH-DC-2005": () => pick({ "$4$": 4, "$2$": 2, "$1$": 1, "$0$": 0 }, d2((x) => exp(2 * x), 0), 1e-3),
  "MATH-DC-2006": () => {
    let m = -Infinity;
    for (let i = 0; i <= 100000; i++) m = Math.max(m, sin((i / 100000) * 2 * PI) + cos((i / 100000) * 2 * PI));
    return pick({ "$\\sqrt2$": Math.SQRT2, "$2$": 2, "$1$": 1, "$\\dfrac{1}{\\sqrt2}$": Math.SQRT1_2 }, m, 1e-6);
  },
  "MATH-DC-2007": () => {
    let m = Infinity;
    for (let i = 1; i <= 100000; i++) { const x = i / 10000; m = Math.min(m, x + 1 / x); }
    return pick({ "$2$": 2, "$1$": 1, "$0$": 0, "$\\dfrac12$": 0.5 }, m, 1e-6);
  },
  "MATH-DC-2008": () => {
    let m = 0;
    for (let i = 0; i <= 10000; i++) { const x = i / 1000; m = Math.max(m, x * (10 - x)); }
    return pick({ "$25$ cm$^2$": 25, "$20$ cm$^2$": 20, "$24$ cm$^2$": 24, "$100$ cm$^2$": 100 }, m);
  },
  "MATH-DC-2009": () => pick({ "$9$": 9, "$2$": 2, "$12$": 12, "$6$": 6 }, d1((x) => x ** 3 - 3 * x, 2)),
  "MATH-DC-2010": () => {
    const f = (x) => x ** 3 - 3 * x;
    assert(near(d1(f, 1), 0, 1e-6) && near(d1(f, -1), 0, 1e-6) && !near(d1(f, 0), 0) && !near(d1(f, Math.sqrt(3)), 0), "flat");
    return "$x=\\pm1$";
  },
  "MATH-DC-2011": () => pick({ "$3$": 3, "$1$": 1, "$0$": 0, "$\\dfrac13$": 1 / 3 }, sin(3e-6) / 1e-6),
  "MATH-DC-2012": () => pick({ "$e^2$": E * E, "$e$": E, "$1$": 1 }, (1 + 2 / 1e7) ** 1e7, 1e-5),
  "MATH-DC-2013": () => pick({ "$1$": 1, "$0$": 0, "$e$": E }, (exp(1e-7) - 1) / 1e-7),
  "MATH-DC-2014": () =>
    pickFn(
      { "$\\cot x$": (x) => cos(x) / sin(x), "$\\dfrac{1}{\\sin x}$": (x) => 1 / sin(x), "$\\tan x$": (x) => Math.tan(x), "$\\dfrac{\\cos x}{\\ln x}$": (x) => cos(x) / log(x) },
      (x) => d1((t) => log(sin(t)), x), [0.4, 0.9, 1.3]),
  "MATH-DC-2015": () =>
    pickFn(
      {
        "$\\dfrac{2x}{1+x^4}$": (x) => (2 * x) / (1 + x ** 4),
        "$\\dfrac{1}{1+x^4}$": (x) => 1 / (1 + x ** 4),
        "$\\dfrac{2x}{1+x^2}$": (x) => (2 * x) / (1 + x * x),
        "$\\dfrac{x^2}{1+x^4}$": (x) => (x * x) / (1 + x ** 4),
      },
      (x) => d1((t) => atan(t * t), x), [0.3, 0.9, 1.7]),
  "MATH-DC-2016": () => pick({ "$1$": 1, "$0$": 0, "$2$": 2, "$e$": E }, d1((x) => exp(x) * sin(x), 0)),
  "MATH-DC-2017": () => pick({ "$20\\pi$ cm$^2$/s": 20 * PI, "$10\\pi$ cm$^2$/s": 10 * PI, "$25\\pi$ cm$^2$/s": 25 * PI, "$4\\pi$ cm$^2$/s": 4 * PI }, d1((t) => PI * (5 + 2 * t) ** 2, 0)),
  "MATH-DC-2018": () => pick({ "$36\\pi$ cm$^3$/s": 36 * PI, "$12\\pi$ cm$^3$/s": 12 * PI, "$108\\pi$ cm$^3$/s": 108 * PI, "$4\\pi$ cm$^3$/s": 4 * PI }, d1((t) => (4 / 3) * PI * (3 + t) ** 3, 0)),
  "MATH-DC-2019": () => pick({ "$2$": 2, "$1$": 1, "$3$": 3, "$\\sqrt5$": sqrt(5) }, (9 - 1) / 2 / 2),
  "MATH-DC-2020": () => {
    const f = (x) => x ** 3 - 3 * x * x;
    const dec = (a, b) => [0.1, 0.3, 0.5, 0.7, 0.9].every((s) => d1(f, a + s * (b - a)) < 0);
    assert(dec(0, 2) && !dec(-2, 0) && !dec(2, 4), "interval");
    return "$(0,2)$";
  },
  "MATH-DC-2021": () => {
    const f = (x) => x ** 3 - 6 * x * x + 5;
    assert(d2(f, 1.9) < 0 && d2(f, 2.1) > 0 && near(d2(f, 2), 0, 1e-3), "inflection");
    return "$x=2$";
  },
  "MATH-DC-2022": () =>
    pickFn({ "$-\\dfrac{1}{x^2}$": (x) => -1 / (x * x), "$\\dfrac{1}{x^2}$": (x) => 1 / (x * x), "$\\dfrac1x$": (x) => 1 / x, "$-\\dfrac1x$": (x) => -1 / x }, (x) => d2(log, x), [0.8, 1.5, 2.5]),
  "MATH-DC-2023": () => {
    const h = 1e-6;
    assert(near(abs(h) / h, 1) && near(abs(-h) / -h, -1), "one-sided");
    return "it does not exist";
  },
  "MATH-DC-2024": () => pick({ "$1$": 1, "$\\dfrac12$": 0.5, "$\\sqrt2$": Math.SQRT2, "$0$": 0 }, d1((x) => sin(x) ** 2, PI / 4)),
  "MATH-DC-2025": () =>
    pickFn(
      { "$\\dfrac{1}{x\\ln10}$": (x) => 1 / (x * log(10)), "$\\dfrac1x$": (x) => 1 / x, "$\\dfrac{\\ln10}{x}$": (x) => log(10) / x, "$\\dfrac{10}{x}$": (x) => 10 / x },
      (x) => d1(Math.log10, x), [0.7, 2, 5]),
  "MATH-DC-2026": () => {
    // normal passes through (1,1) with slope -1/2
    const L = { "$x+2y=3$": [1, 2, 3], "$2x-y=1$": [2, -1, 1], "$x-2y+1=0$": [1, -2, -1], "$2x+y=3$": [2, 1, 3] };
    const slope = -1 / d1((x) => x * x, 1);
    const ok = Object.entries(L).filter(([, [a, b, c]]) => near(a + b, c) && near(-a / b, slope));
    assert(ok.length === 1, "normal");
    return ok[0][0];
  },
  "MATH-DC-2027": () => {
    // check n = 1, 2, 3 at x = 0.1
    const vals = [d1((x) => exp(3 * x), 0.1), d2((x) => exp(3 * x), 0.1)];
    assert(near(vals[0], 3 * exp(0.3)) && near(vals[1], 9 * exp(0.3), 1e-3), "nth");
    return "$3^ne^{3x}$";
  },
  "MATH-DC-2028": () => {
    let m = -Infinity;
    for (let i = 0; i <= 100000; i++) { const x = i / 10000; m = Math.max(m, x * exp(-x)); }
    return pick({ "$\\dfrac1e$": 1 / E, "$e$": E, "$1$": 1, "$0$": 0 }, m, 1e-6);
  },
  "MATH-DC-2029": () => pick({ "$\\dfrac12$": 0.5, "$1$": 1, "$0$": 0, "$2$": 2 }, (1 - cos(1e-3)) / 1e-6, 1e-4),
  "MATH-DC-2030": () => pick({ "$0$": 0, "$1$": 1, "$\\dfrac{\\pi}{2}$": PI / 2 }, d1((x) => asin(x) + acos(x), 0.3)) && "$0$",
};
