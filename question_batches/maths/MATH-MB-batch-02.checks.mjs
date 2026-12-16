// Answer checks for MATH-MB-batch-02.json (run via question_batches/check.mjs).
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
const PI = Math.PI;

export const checks = {
  "MATH-MB-2031": () => (assert(2 ** 4 === 16, "subsets"), "$16$"),
  "MATH-MB-2032": () => {
    const A = [1, 2, 3, 4], B = [3, 4, 5];
    assert(A.filter((x) => B.includes(x)).join() === "3,4", "cap");
    return "$\\{3,4\\}$";
  },
  "MATH-MB-2033": () => (assert(20 + 15 - 5 === 30, "union"), "$30$"),
  "MATH-MB-2034": () => (assert(40 - (25 + 20 - 10) === 5, "neither"), "$5$"),
  "MATH-MB-2035": () => (assert((12 / 4) * 10 === 30, "y"), "$30$"),
  "MATH-MB-2036": () => (assert((6 * 10) / 15 === 4, "days"), "$4$"),
  "MATH-MB-2037": () => (assert(near(1.5 ** 2 - 1, 1.25), "increase"), "$125\\%$"),
  "MATH-MB-2038": () => (assert([3, 7, 1, 9, 5].sort((a, b) => a - b)[2] === 5, "median"), "$5$"),
  "MATH-MB-2039": () => {
    const c = {};
    for (const x of [2, 3, 3, 5, 7, 3, 5]) c[x] = (c[x] || 0) + 1;
    const top = Object.entries(c).sort((a, b) => b[1] - a[1]);
    assert(top[0][0] === "3" && top[0][1] > top[1][1], "mode");
    return "$3$";
  },
  "MATH-MB-2040": () => (assert(5 * 12 - 4 * 10 === 20, "removed"), "$20$"),
  "MATH-MB-2041": () => (assert(((1000 - 800) / 800) * 100 === 25, "profit"), "$25\\%$"),
  "MATH-MB-2042": () => (assert(near(960 / 0.8, 1200), "CP"), "Rs 1200"),
  "MATH-MB-2043": () => (assert(near(10000 * 1.1 ** 2, 12100), "A"), "Rs 12 100"),
  "MATH-MB-2044": () => (assert(near(1 / (1 / 6 + 1 / 3), 2), "days"), "$2$ days"),
  "MATH-MB-2045": () => (assert(near(1 / (1 / 4 - 1 / 6), 12), "hours"), "$12$ hours"),
  "MATH-MB-2046": () => (assert(near((22 / 7) * 49 * 10, 1540), "V"), "$1540$ cm$^3$"),
  "MATH-MB-2047": () => (assert(near((1 / 3) * PI * 9 * 4, 12 * PI), "V"), "$12\\pi$ cm$^3$"),
  "MATH-MB-2048": () => (assert(2 ** 3 === 8, "V"), "8 times"),
  "MATH-MB-2049": () => {
    // C on circle x²+y²=1, A(-1,0), B(1,0): CA·CB = 0
    const t = 1.1, C = [Math.cos(t), Math.sin(t)];
    assert(near((-1 - C[0]) * (1 - C[0]) + (0 - C[1]) * (0 - C[1]), 0), "right angle");
    return "$90^\\circ$";
  },
  "MATH-MB-2050": () => (assert(2 ** 2 === 4 && 3 ** 2 === 9, "ratio"), "$4:9$"),
  "MATH-MB-2051": () => (assert(16 - 16 === 0, "disc"), "real and equal"),
  "MATH-MB-2052": () => {
    for (const x of [1 + Math.SQRT2, 1 - Math.SQRT2]) assert(near(x * x - 2 * x - 1, 0), "root");
    return "$x=1\\pm\\sqrt2$";
  },
  "MATH-MB-2053": () => {
    for (const x of [0, 2, 3.5, -4]) assert(near(2 / (x + 1) + 3 / (x - 1), (5 * x + 1) / ((x + 1) * (x - 1))), "pf");
    return "$\\dfrac{2}{x+1}+\\dfrac{3}{x-1}$";
  },
  "MATH-MB-2054": () => (assert(parseInt("1011", 2) === 11, "bin"), "$11$"),
  "MATH-MB-2055": () => (assert((13).toString(2) === "1101", "bin"), "$1101_2$"),
  "MATH-MB-2056": () => (assert(Number((0.004567).toPrecision(2)) === 0.0046, "sf"), "$0.0046$"),
  "MATH-MB-2057": () => (assert(near(Math.sqrt(0.0081), 0.09), "sqrt"), "$0.09$"),
  "MATH-MB-2058": () => (assert(49 - 48 === 1 && (4 - 3) ** 2 === 1, "sq"), "$1$"),
  "MATH-MB-2059": () => (assert(120 - 50 === 70, "angle"), "$70^\\circ$"),
  "MATH-MB-2060": () => {
    // centre angle 100°: points A, B at ±50° from the top... check inscribed angle numerically
    const a = (90 - 50) * (PI / 180), b = (90 + 50) * (PI / 180), A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)];
    const P = [Math.cos(-PI / 3), Math.sin(-PI / 3)];
    const u = [A[0] - P[0], A[1] - P[1]], v = [B[0] - P[0], B[1] - P[1]];
    const ang = (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / PI;
    assert(Math.abs(ang - 50) < 1e-9, `angle ${ang}`);
    return "$50^\\circ$";
  },
};
