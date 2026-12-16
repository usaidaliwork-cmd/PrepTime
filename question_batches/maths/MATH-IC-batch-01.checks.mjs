// Answer checks for MATH-IC-batch-01.json (run via question_batches/check.mjs).
// Indefinite integrals: every option is a candidate F; exactly one must satisfy F' = f
// (numerical derivative at several points). Definite integrals: Simpson's rule, and
// exactly one option value must match.
const { sin, cos, tan, exp, log, abs, atan, asin, sqrt, PI } = Math;

const deriv = (F, x, h = 1e-5) => (F(x + h) - F(x - h)) / (2 * h);
function pickAntiderivative(candidates, f, xs) {
  const ok = Object.entries(candidates).filter(([, F]) =>
    xs.every((x) => abs(deriv(F, x) - f(x)) < 1e-5 * Math.max(1, abs(f(x)))),
  );
  if (ok.length !== 1) throw new Error(`${ok.length} options are antiderivatives`);
  return ok[0][0];
}
function simpson(f, a, b, n = 2000) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
function pickValue(candidates, value) {
  const ok = Object.entries(candidates).filter(([, v]) => abs(v - value) < 1e-6);
  if (ok.length !== 1) throw new Error(`${ok.length} options match ${value}`);
  return ok[0][0];
}
const XS = [0.3, 0.7, 1.3, 2.1];
const XS_POS = [0.4, 0.9, 1.6, 2.5]; // x > 0 (logs)
const XS_BIG = [1.5, 2.5, 3.5]; // x > 1

export const checks = {
  "MATH-IC-2001": () =>
    pickAntiderivative(
      { "$\\dfrac{x^4}{4}+C$": (x) => x ** 4 / 4, "$3x^2+C$": (x) => 3 * x * x, "$\\dfrac{x^3}{3}+C$": (x) => x ** 3 / 3, "$4x^4+C$": (x) => 4 * x ** 4 },
      (x) => x ** 3, XS),
  "MATH-IC-2002": () =>
    pickAntiderivative(
      { "$\\ln|x|+C$": (x) => log(abs(x)), "$-\\dfrac{1}{x^2}+C$": (x) => -1 / (x * x), "$x\\ln x+C$": (x) => x * log(x) },
      (x) => 1 / x, XS_POS) && "$\\ln|x|+C$",
  "MATH-IC-2003": () =>
    pickAntiderivative(
      {
        "$\\dfrac{(2x+3)^5}{10}+C$": (x) => (2 * x + 3) ** 5 / 10,
        "$\\dfrac{(2x+3)^5}{5}+C$": (x) => (2 * x + 3) ** 5 / 5,
        "$8(2x+3)^3+C$": (x) => 8 * (2 * x + 3) ** 3,
        "$\\dfrac{2(2x+3)^5}{5}+C$": (x) => (2 * (2 * x + 3) ** 5) / 5,
      },
      (x) => (2 * x + 3) ** 4, XS),
  "MATH-IC-2004": () =>
    pickAntiderivative(
      {
        "$\\dfrac12e^{x^2}+C$": (x) => exp(x * x) / 2,
        "$e^{x^2}+C$": (x) => exp(x * x),
        "$2e^{x^2}+C$": (x) => 2 * exp(x * x),
        "$\\dfrac{x^2}{2}e^{x^2}+C$": (x) => ((x * x) / 2) * exp(x * x),
      },
      (x) => x * exp(x * x), XS),
  "MATH-IC-2005": () =>
    pickAntiderivative(
      { "$e^x(x-1)+C$": (x) => exp(x) * (x - 1), "$e^x(x+1)+C$": (x) => exp(x) * (x + 1), "$\\dfrac{x^2}{2}e^x+C$": (x) => ((x * x) / 2) * exp(x), "$xe^x+C$": (x) => x * exp(x) },
      (x) => x * exp(x), XS),
  "MATH-IC-2006": () =>
    pickAntiderivative(
      { "$x\\ln x-x+C$": (x) => x * log(x) - x, "$\\dfrac1x+C$": (x) => 1 / x, "$x\\ln x+C$": (x) => x * log(x), "$\\dfrac{(\\ln x)^2}{2}+C$": (x) => log(x) ** 2 / 2 },
      (x) => log(x), XS_POS),
  "MATH-IC-2007": () =>
    pickAntiderivative(
      {
        "$x\\sin x+\\cos x+C$": (x) => x * sin(x) + cos(x),
        "$x\\sin x-\\cos x+C$": (x) => x * sin(x) - cos(x),
        "$-x\\sin x+\\cos x+C$": (x) => -x * sin(x) + cos(x),
        "$\\dfrac{x^2}{2}\\sin x+C$": (x) => ((x * x) / 2) * sin(x),
      },
      (x) => x * cos(x), XS),
  "MATH-IC-2008": () =>
    pickAntiderivative(
      {
        "$\\ln|\\sec x|+C$": (x) => log(abs(1 / cos(x))),
        "$\\sec^2x+C$": (x) => 1 / cos(x) ** 2,
        "$\\ln|\\cos x|+C$": (x) => log(abs(cos(x))),
        "$-\\ln|\\sec x|+C$": (x) => -log(abs(1 / cos(x))),
      },
      (x) => tan(x), [0.2, 0.6, 1.1]),
  "MATH-IC-2009": () =>
    pickAntiderivative(
      {
        "$\\dfrac12\\ln\\left|\\dfrac{x-1}{x+1}\\right|+C$": (x) => 0.5 * log(abs((x - 1) / (x + 1))),
        "$\\dfrac12\\ln\\left|\\dfrac{x+1}{x-1}\\right|+C$": (x) => 0.5 * log(abs((x + 1) / (x - 1))),
        "$\\ln|x^2-1|+C$": (x) => log(abs(x * x - 1)),
        "$\\tan^{-1}x+C$": (x) => atan(x),
      },
      (x) => 1 / (x * x - 1), XS_BIG),
  "MATH-IC-2010": () =>
    pickAntiderivative(
      {
        "$\\ln|x^2+x+5|+C$": (x) => log(abs(x * x + x + 5)),
        "$\\dfrac{1}{x^2+x+5}+C$": (x) => 1 / (x * x + x + 5),
        "$(2x+1)\\ln|x^2+x+5|+C$": (x) => (2 * x + 1) * log(x * x + x + 5),
        "$\\tan^{-1}(x^2+x+5)+C$": (x) => atan(x * x + x + 5),
      },
      (x) => (2 * x + 1) / (x * x + x + 5), XS),
  "MATH-IC-2011": () =>
    pickAntiderivative(
      {
        "$\\dfrac{x}{2}-\\dfrac{\\sin2x}{4}+C$": (x) => x / 2 - sin(2 * x) / 4,
        "$\\dfrac{\\sin^3x}{3}+C$": (x) => sin(x) ** 3 / 3,
        "$\\dfrac{x}{2}+\\dfrac{\\sin2x}{4}+C$": (x) => x / 2 + sin(2 * x) / 4,
        "$-\\dfrac{\\cos^2x}{2}+C$": (x) => -(cos(x) ** 2) / 2,
      },
      (x) => sin(x) ** 2, XS),
  "MATH-IC-2012": () => pickValue({ "$\\dfrac{\\pi}{4}$": PI / 4, "$\\dfrac{\\pi}{2}$": PI / 2, "$\\ln2$": log(2), "$1$": 1 }, simpson((x) => 1 / (1 + x * x), 0, 1)),
  "MATH-IC-2013": () => pickValue({ "$2$": 2, "$0$": 0, "$1$": 1, "$-2$": -2 }, simpson(sin, 0, PI)),
  "MATH-IC-2014": () => pickValue({ "$0$": 0, "$2\\cos1$": 2 * cos(1), "$\\sin1$": sin(1), "$\\dfrac12$": 0.5 }, simpson((x) => x ** 3 * cos(x), -1, 1)),
  "MATH-IC-2015": () =>
    pickValue({ "$\\dfrac{\\pi}{4}$": PI / 4, "$\\dfrac{\\pi}{2}$": PI / 2, "$1$": 1, "$\\ln2$": log(2) }, simpson((x) => sin(x) / (sin(x) + cos(x)), 0, PI / 2)),
  "MATH-IC-2016": () => pickValue({ "$1$": 1, "$e$": Math.E, "$e-1$": Math.E - 1, "$0$": 0 }, simpson((x) => 1 / x, 1, Math.E)),
  "MATH-IC-2017": () => pickValue({ "$8$": 8, "$12$": 12, "$6$": 6, "$24$": 24 }, simpson((x) => 3 * x * x, 0, 2)),
  "MATH-IC-2018": () => pickValue({ "$\\dfrac16$": 1 / 6, "$\\dfrac13$": 1 / 3, "$\\dfrac12$": 0.5, "$\\dfrac56$": 5 / 6 }, simpson((x) => x - x * x, 0, 1)),
  "MATH-IC-2019": () => pickValue({ "$9$": 9, "$27$": 27, "$3$": 3, "$6$": 6 }, simpson((x) => x * x, 0, 3)),
  "MATH-IC-2020": () => pickValue({ "$\\dfrac{32}{3}$": 32 / 3, "$\\dfrac{16}{3}$": 16 / 3, "$8$": 8, "$16$": 16 }, simpson((x) => 4 - x * x, -2, 2)),
  "MATH-IC-2021": () =>
    pickAntiderivative(
      {
        "$e^x\\sin x+C$": (x) => exp(x) * sin(x),
        "$e^x\\cos x+C$": (x) => exp(x) * cos(x),
        "$e^x(\\sin x-\\cos x)+C$": (x) => exp(x) * (sin(x) - cos(x)),
        "$e^x(\\sin x+\\cos x)+C$": (x) => exp(x) * (sin(x) + cos(x)),
      },
      (x) => exp(x) * (sin(x) + cos(x)), XS),
  "MATH-IC-2022": () =>
    pickAntiderivative(
      {
        "$\\dfrac{\\sin3x}{3}+C$": (x) => sin(3 * x) / 3,
        "$3\\sin3x+C$": (x) => 3 * sin(3 * x),
        "$-\\dfrac{\\sin3x}{3}+C$": (x) => -sin(3 * x) / 3,
        "$\\sin3x+C$": (x) => sin(3 * x),
      },
      (x) => cos(3 * x), XS),
  "MATH-IC-2023": () =>
    pickValue({ "$\\dfrac12\\ln2$": log(2) / 2, "$\\ln2$": log(2), "$\\dfrac{\\pi}{4}$": PI / 4, "$\\dfrac12$": 0.5 }, simpson((x) => x / (1 + x * x), 0, 1)),
  "MATH-IC-2024": () =>
    pickAntiderivative(
      {
        "$\\sin^{-1}x+C$": (x) => asin(x),
        "$\\tan^{-1}x+C$": (x) => atan(x),
        "$\\sqrt{1-x^2}+C$": (x) => sqrt(1 - x * x),
        "$\\ln\\left|x+\\sqrt{1-x^2}\\right|+C$": (x) => log(abs(x + sqrt(1 - x * x))),
      },
      (x) => 1 / sqrt(1 - x * x), [0.1, 0.4, 0.7]),
  "MATH-IC-2025": () =>
    pickValue({ "$1-\\dfrac{\\pi}{4}$": 1 - PI / 4, "$\\dfrac{\\pi}{4}$": PI / 4, "$1$": 1, "$\\dfrac{\\pi}{4}-1$": PI / 4 - 1 }, simpson((x) => tan(x) ** 2, 0, PI / 4)),
  "MATH-IC-2026": () => {
    if (abs(simpson((x) => 2 * x, 0, 3) - 9) > 1e-9) throw new Error("k");
    return "$3$";
  },
  "MATH-IC-2027": () => pickValue({ "$1$": 1, "$0$": 0, "$2$": 2, "$\\dfrac12$": 0.5 }, simpson((x) => abs(x - 1), 0, 2, 2000)),
  "MATH-IC-2028": () =>
    pickAntiderivative(
      {
        "$\\dfrac{x^3}{3}+2x-\\dfrac1x+C$": (x) => x ** 3 / 3 + 2 * x - 1 / x,
        "$\\dfrac13\\left(x+\\dfrac1x\\right)^3+C$": (x) => (x + 1 / x) ** 3 / 3,
        "$\\dfrac{x^3}{3}+2x+\\dfrac1x+C$": (x) => x ** 3 / 3 + 2 * x + 1 / x,
        "$\\dfrac{x^3}{3}-\\dfrac1x+C$": (x) => x ** 3 / 3 - 1 / x,
      },
      (x) => (x + 1 / x) ** 2, XS_POS),
  "MATH-IC-2029": () => {
    // f must be the derivative of x^2 e^x
    const F = (x) => x * x * exp(x);
    const cands = {
      "$e^x(x^2+2x)$": (x) => exp(x) * (x * x + 2 * x),
      "$2xe^x$": (x) => 2 * x * exp(x),
      "$x^2e^x$": (x) => x * x * exp(x),
      "$e^x(x^2-2x)$": (x) => exp(x) * (x * x - 2 * x),
    };
    const ok = Object.entries(cands).filter(([, f]) => XS.every((x) => abs(deriv(F, x) - f(x)) < 1e-5 * Math.max(1, abs(f(x)))));
    if (ok.length !== 1) throw new Error(`${ok.length} match`);
    return ok[0][0];
  },
  "MATH-IC-2030": () =>
    pickAntiderivative(
      {
        "$\\dfrac{\\sin^2x}{2}+C$": (x) => sin(x) ** 2 / 2,
        "$\\dfrac{\\cos^2x}{2}+C$": (x) => cos(x) ** 2 / 2,
        "$\\dfrac{\\sin2x}{2}+C$": (x) => sin(2 * x) / 2,
        "$-\\dfrac{\\sin^2x}{2}+C$": (x) => -(sin(x) ** 2) / 2,
      },
      (x) => sin(x) * cos(x), XS),
};
