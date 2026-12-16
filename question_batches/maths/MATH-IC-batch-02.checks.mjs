// Answer checks for MATH-IC-batch-02.json (run via question_batches/check.mjs).
// Indefinite integrals: exactly one option F must satisfy F' = f numerically.
// Definite integrals: Simpson's rule, and exactly one option value must match.
const { sin, cos, tan, exp, log, abs, atan, asin, sqrt, PI, E } = Math;
const deriv = (F, x, h = 1e-5) => (F(x + h) - F(x - h)) / (2 * h);
function pickAntiderivative(candidates, f, xs) {
  const ok = Object.entries(candidates).filter(([, F]) => xs.every((x) => abs(deriv(F, x) - f(x)) < 1e-5 * Math.max(1, abs(f(x)))));
  if (ok.length !== 1) throw new Error(`${ok.length} options are antiderivatives`);
  return ok[0][0];
}
function simpson(f, a, b, n = 2000) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
function pickValue(candidates, value, eps = 1e-6) {
  const ok = Object.entries(candidates).filter(([, v]) => abs(v - value) < eps);
  if (ok.length !== 1) throw new Error(`${ok.length} options match ${value}`);
  return ok[0][0];
}
const XS = [0.3, 0.7, 1.3];
const XP = [0.4, 1.6, 2.5]; // x > 0
const XL = [1.5, 2.5, 4]; // x > 1

export const checks = {
  "MATH-IC-2031": () =>
    pickAntiderivative({ "$\\tan x+C$": tan, "$\\sec x\\tan x+C$": (x) => tan(x) / cos(x), "$\\dfrac{\\sec^3x}{3}+C$": (x) => 1 / cos(x) ** 3 / 3, "$-\\cot x+C$": (x) => -1 / tan(x) }, (x) => 1 / cos(x) ** 2, XS),
  "MATH-IC-2032": () =>
    pickAntiderivative({ "$\\dfrac{e^{3x}}{3}+C$": (x) => exp(3 * x) / 3, "$3e^{3x}+C$": (x) => 3 * exp(3 * x), "$e^{3x}+C$": (x) => exp(3 * x), "$\\dfrac{e^{3x+1}}{3x+1}+C$": (x) => exp(3 * x + 1) / (3 * x + 1) }, (x) => exp(3 * x), XS),
  "MATH-IC-2033": () =>
    pickAntiderivative({ "$\\ln|x+2|+C$": (x) => log(abs(x + 2)), "$-\\dfrac{1}{(x+2)^2}+C$": (x) => -1 / (x + 2) ** 2, "$\\dfrac{(x+2)^2}{2}+C$": (x) => (x + 2) ** 2 / 2, "$\\ln|x|+2+C$": (x) => log(abs(x)) + 2 }, (x) => 1 / (x + 2), XP),
  "MATH-IC-2034": () =>
    pickAntiderivative({ "$\\dfrac{x}{2}+\\dfrac{\\sin2x}{4}+C$": (x) => x / 2 + sin(2 * x) / 4, "$\\dfrac{x}{2}-\\dfrac{\\sin2x}{4}+C$": (x) => x / 2 - sin(2 * x) / 4, "$\\dfrac{\\cos^3x}{3}+C$": (x) => cos(x) ** 3 / 3, "$\\sin^2x+C$": (x) => sin(x) ** 2 }, (x) => cos(x) ** 2, XS),
  "MATH-IC-2035": () =>
    pickAntiderivative({ "$\\dfrac12\\ln(x^2+4)+C$": (x) => log(x * x + 4) / 2, "$\\ln(x^2+4)+C$": (x) => log(x * x + 4), "$\\dfrac12\\tan^{-1}\\dfrac{x}{2}+C$": (x) => atan(x / 2) / 2, "$2\\ln(x^2+4)+C$": (x) => 2 * log(x * x + 4) }, (x) => x / (x * x + 4), XS),
  "MATH-IC-2036": () =>
    pickAntiderivative({ "$\\dfrac13\\tan^{-1}\\dfrac{x}{3}+C$": (x) => atan(x / 3) / 3, "$\\tan^{-1}\\dfrac{x}{3}+C$": (x) => atan(x / 3), "$3\\tan^{-1}\\dfrac{x}{3}+C$": (x) => 3 * atan(x / 3), "$\\dfrac19\\tan^{-1}x+C$": (x) => atan(x) / 9 }, (x) => 1 / (x * x + 9), XS),
  "MATH-IC-2037": () =>
    pickAntiderivative({ "$\\sin^{-1}\\dfrac{x}{2}+C$": (x) => asin(x / 2), "$\\dfrac12\\sin^{-1}\\dfrac{x}{2}+C$": (x) => asin(x / 2) / 2, "$\\sin^{-1}2x+C$": (x) => asin(Math.min(1, 2 * x)), "$\\dfrac12\\tan^{-1}\\dfrac{x}{2}+C$": (x) => atan(x / 2) / 2 }, (x) => 1 / sqrt(4 - x * x), [0.1, 0.3, 0.45]),
  "MATH-IC-2038": () =>
    pickAntiderivative({ "$e^x(x^2-2x+2)+C$": (x) => exp(x) * (x * x - 2 * x + 2), "$e^x(x^2+2x+2)+C$": (x) => exp(x) * (x * x + 2 * x + 2), "$e^x(x^2-2x)+C$": (x) => exp(x) * (x * x - 2 * x), "$\\dfrac{x^3}{3}e^x+C$": (x) => (x ** 3 / 3) * exp(x) }, (x) => x * x * exp(x), XS),
  "MATH-IC-2039": () =>
    pickAntiderivative({ "$\\sin x-x\\cos x+C$": (x) => sin(x) - x * cos(x), "$x\\cos x-\\sin x+C$": (x) => x * cos(x) - sin(x), "$-x\\cos x-\\sin x+C$": (x) => -x * cos(x) - sin(x), "$\\dfrac{x^2}{2}\\sin x+C$": (x) => (x * x / 2) * sin(x) }, (x) => x * sin(x), XS),
  "MATH-IC-2040": () =>
    pickAntiderivative({ "$\\dfrac{e^x}{x}+C$": (x) => exp(x) / x, "$e^x\\ln x+C$": (x) => exp(x) * log(x), "$-\\dfrac{e^x}{x^2}+C$": (x) => -exp(x) / (x * x), "$\\dfrac{e^x}{x^2}+C$": (x) => exp(x) / (x * x) }, (x) => exp(x) * (1 / x - 1 / (x * x)), XP),
  "MATH-IC-2041": () =>
    pickAntiderivative(
      {
        "$-\\dfrac{\\cos4x}{8}-\\dfrac{\\cos2x}{4}+C$": (x) => -cos(4 * x) / 8 - cos(2 * x) / 4,
        "$\\dfrac{\\cos4x}{8}+\\dfrac{\\cos2x}{4}+C$": (x) => cos(4 * x) / 8 + cos(2 * x) / 4,
        "$-\\dfrac{\\cos3x\\sin x}{3}+C$": (x) => (-cos(3 * x) * sin(x)) / 3,
        "$-\\dfrac{\\cos4x}{4}-\\dfrac{\\cos2x}{2}+C$": (x) => -cos(4 * x) / 4 - cos(2 * x) / 2,
      },
      (x) => sin(3 * x) * cos(x), XS),
  "MATH-IC-2042": () => pickValue({ "$1$": 1, "$0$": 0, "$-1$": -1, "$\\dfrac{\\pi}{2}$": PI / 2 }, simpson(cos, 0, PI / 2)),
  "MATH-IC-2043": () => pickValue({ "$e-1$": E - 1, "$e$": E, "$1$": 1, "$e+1$": E + 1 }, simpson(exp, 0, 1)),
  "MATH-IC-2044": () => pickValue({ "$\\dfrac{\\pi}{4}$": PI / 4, "$\\dfrac{\\pi}{2}$": PI / 2, "$\\dfrac12$": 0.5, "$1$": 1 }, simpson((x) => sin(x) ** 2, 0, PI / 2)),
  "MATH-IC-2045": () => pickValue({ "$4$": 4, "$0$": 0, "$8$": 8, "$2$": 2 }, simpson((x) => x ** 3 + 1, -2, 2)),
  "MATH-IC-2046": () => pickValue({ "$0$": 0, "$9$": 9, "$18$": 18, "$-9$": -9 }, simpson((x) => x * x - 2 * x, 0, 3)),
  "MATH-IC-2047": () => pickValue({ "$\\dfrac43$": 4 / 3, "$\\dfrac83$": 8 / 3, "$4$": 4, "$\\dfrac23$": 2 / 3 }, simpson((x) => 2 * x - x * x, 0, 2)),
  "MATH-IC-2048": () => pickValue({ "$2$": 2, "$e^2$": E * E, "$e^2-1$": E * E - 1, "$1$": 1 }, simpson((x) => 1 / x, 1, E * E)),
  "MATH-IC-2049": () => pickValue({ "$4$": 4, "$0$": 0, "$2$": 2, "$2\\pi$": 2 * PI }, simpson((x) => abs(sin(x)), 0, 2 * PI, 4000), 1e-5),
  "MATH-IC-2050": () => pickValue({ "$2$": 2, "$0$": 0, "$1$": 1, "$\\pi$": PI }, simpson((x) => abs(cos(x)), 0, PI, 4000), 1e-5),
  "MATH-IC-2051": () => {
    const opts = { "$x^3+4$": (x) => x ** 3 + 4, "$x^3+5$": (x) => x ** 3 + 5, "$6x$": (x) => 6 * x, "$x^3-4$": (x) => x ** 3 - 4 };
    const ok = Object.entries(opts).filter(([, F]) => abs(F(1) - 5) < 1e-9 && XS.every((x) => abs(deriv(F, x) - 3 * x * x) < 1e-5));
    if (ok.length !== 1) throw new Error("F");
    return ok[0][0];
  },
  "MATH-IC-2052": () => pickValue({ "$8$ m": 8, "$12$ m": 12, "$6$ m": 6, "$24$ m": 24 }, simpson((t) => 3 * t * t, 0, 2)),
  "MATH-IC-2053": () =>
    pickAntiderivative({ "$\\tan x-x+C$": (x) => tan(x) - x, "$\\dfrac{\\tan^3x}{3}+C$": (x) => tan(x) ** 3 / 3, "$\\sec^2x+C$": (x) => 1 / cos(x) ** 2, "$\\tan x+x+C$": (x) => tan(x) + x }, (x) => tan(x) ** 2, XS),
  "MATH-IC-2054": () =>
    pickAntiderivative({ "$\\ln(\\ln x)+C$": (x) => log(log(x)), "$\\dfrac{(\\ln x)^2}{2}+C$": (x) => log(x) ** 2 / 2, "$\\ln x+C$": log, "$\\dfrac{1}{\\ln x}+C$": (x) => 1 / log(x) }, (x) => 1 / (x * log(x)), XL),
  "MATH-IC-2055": () =>
    pickAntiderivative({ "$\\dfrac{(\\ln x)^2}{2}+C$": (x) => log(x) ** 2 / 2, "$\\ln(\\ln x)+C$": (x) => log(log(x)), "$\\dfrac{\\ln x}{x^2}+C$": (x) => log(x) / (x * x), "$x\\ln x-x+C$": (x) => x * log(x) - x }, (x) => log(x) / x, XL),
  "MATH-IC-2056": () => pickValue({ "$\\dfrac{1}{110}$": 1 / 110, "$\\dfrac{1}{10}$": 0.1, "$\\dfrac{1}{11}$": 1 / 11, "$\\dfrac{1}{90}$": 1 / 90 }, simpson((x) => x * (1 - x) ** 9, 0, 1)),
  "MATH-IC-2057": () => {
    const G = (x) => simpson((t) => t * t, 0, x, 200);
    if (![0.5, 1.2, 2].every((x) => abs(deriv(G, x, 1e-3) - x * x) < 1e-4)) throw new Error("FTC");
    return "$x^2$";
  },
  "MATH-IC-2058": () =>
    pickAntiderivative({ "$\\tan\\dfrac{x}{2}+C$": (x) => tan(x / 2), "$\\ln|1+\\cos x|+C$": (x) => log(abs(1 + cos(x))), "$\\cot\\dfrac{x}{2}+C$": (x) => 1 / tan(x / 2), "$2\\tan\\dfrac{x}{2}+C$": (x) => 2 * tan(x / 2) }, (x) => 1 / (1 + cos(x)), XS),
  "MATH-IC-2059": () =>
    pickAntiderivative({ "$\\dfrac23x^{3/2}+C$": (x) => (2 / 3) * x ** 1.5, "$\\dfrac32x^{3/2}+C$": (x) => 1.5 * x ** 1.5, "$\\dfrac{1}{2\\sqrt x}+C$": (x) => 1 / (2 * sqrt(x)), "$x^{3/2}+C$": (x) => x ** 1.5 }, sqrt, XP),
  "MATH-IC-2060": () =>
    pickAntiderivative({ "$\\dfrac{x^2}{2}+C$": (x) => (x * x) / 2, "$e^{\\ln x}+C$": (x) => exp(log(x)), "$x\\,e^{\\ln x}+C$": (x) => x * exp(log(x)), "$\\ln x+C$": log }, (x) => exp(log(x)), XP),
};
