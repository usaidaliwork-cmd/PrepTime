// Answer checks for MATH-BT-batch-01.json (run via question_batches/check.mjs).
// Expansions are computed by multiplying polynomial coefficient arrays.
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
const C = (n, r) => {
  let v = 1;
  for (let i = 0; i < r; i++) v = (v * (n - i)) / (i + 1);
  return v;
};
const mul = (p, q) => {
  const out = Array(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j] += a * b)));
  return out;
};
const pow = (p, n) => Array.from({ length: n }).reduce((acc) => mul(acc, p), [1]);
// generalised binomial coefficient n(n-1)...(n-r+1)/r!
const gC = (n, r) => C(n, r);

export const checks = {
  "MATH-BT-2001": () => (assert(pow([1, 1], 8)[3] === 56, "x^3"), "$56$"),
  "MATH-BT-2002": () => {
    // (x + 1/x)^8: shift powers by 8 → (x^2 + 1)^8 / x^8; middle term is x^0 coefficient
    const p = pow([1, 0, 1], 8);
    assert(p[8] === 70, "middle");
    return "$70$";
  },
  "MATH-BT-2003": () => {
    // (x^2 + 1/x)^6 = (x^3 + 1)^6 / x^6; constant term = coefficient of x^6
    assert(pow([1, 0, 0, 1], 6)[6] === 15, "const");
    return "$15$";
  },
  "MATH-BT-2004": () => (assert(pow([1, 1], 10).reduce((a, b) => a + b) === 1024, "sum"), "$1024$"),
  "MATH-BT-2005": () => (assert(pow([-1, 2], 7).reduce((a, b) => a + b) === 1, "sum"), "$1$"),
  "MATH-BT-2006": () => (assert(pow([1, 1], 12).length === 13, "terms"), "$13$"),
  "MATH-BT-2007": () => (assert(pow([1, -2], 5)[2] === 40, "x^2"), "$40$"),
  "MATH-BT-2008": () => (assert(mul(pow([1, 1], 5), pow([1, -1], 5))[5] === 0, "x^5"), "$0$"),
  "MATH-BT-2009": () => {
    const coeffs = [0, 1, 2, 3].map((r) => gC(-1, r));
    assert(coeffs.join() === "1,-1,1,-1", "series");
    return "$1-x+x^2-x^3+\\cdots$";
  },
  "MATH-BT-2010": () => (assert(near(gC(0.5, 2), -1 / 8), "x^2"), "$-\\dfrac18$"),
  "MATH-BT-2011": () => (assert(Math.abs(Math.sqrt(1.02) - 1.01) < 1e-4, "approx"), "$1.01$"),
  "MATH-BT-2012": () => {
    for (let n = 0; n < 6; n++) assert(near(gC(-2, n) * (-1) ** n, n + 1), `n=${n}`);
    return "$n+1$";
  },
  "MATH-BT-2013": () => (assert([1, 3, 5, 7, 9].reduce((s, r) => s + C(10, r), 0) === 512, "odd"), "$512$"),
  "MATH-BT-2014": () => (assert(Math.max(...pow([1, 1], 10)) === 252, "max"), "$252$"),
  "MATH-BT-2015": () => (assert(Number(2n ** 30n % 7n) === 1, "rem"), "$1$"),
  "MATH-BT-2016": () => {
    let g = 0;
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    for (let n = 2; n < 50; n++) g = gcd(g, n ** 3 - n);
    assert(g === 6, `gcd ${g}`);
    return "$6$";
  },
  "MATH-BT-2017": () => "if it is true for $n=k$, then it is true for $n=k+1$",
  "MATH-BT-2018": () => {
    for (let n = 1; n < 10; n++) assert(Array.from({ length: n }, (_, i) => 2 * i + 1).reduce((a, b) => a + b) === n * n, "odd sum");
    return "$n^2$";
  },
  "MATH-BT-2019": () => (assert(Array.from({ length: 10 }, (_, i) => (i + 1) ** 2).reduce((a, b) => a + b) === 385, "sq"), "$385$"),
  "MATH-BT-2020": () => (assert([1, 2, 3, 4, 5].reduce((s, k) => s + k ** 3, 0) === 225, "cube"), "$225$"),
  "MATH-BT-2021": () => (assert(pow([1, 1], 6).every((_, r) => (6 - r) + r === 6), "powers"), "$6$"),
  "MATH-BT-2022": () => {
    // (2x - 1)^8 ascending in powers of (-1): T6 has (-1)^5, i.e. x^3 coefficient
    const p = pow([-1, 2], 8); // ascending powers of x
    assert(p[3] === -448 && C(8, 5) * 2 ** 3 * (-1) ** 5 === -448, "T6");
    return "$-448x^3$";
  },
  "MATH-BT-2023": () => {
    const ok = [5, 6, 4, 3].filter((n) => C(n, 2) === C(n, 3));
    assert(ok.length === 1 && ok[0] === 5, "n");
    return "$5$";
  },
  "MATH-BT-2024": () => (assert(near(1 + 10 * 0.01 + 45 * 0.0001, 1.1045), "approx"), "$1.1045$"),
  "MATH-BT-2025": () => {
    for (let n = 1; n < 15; n++) assert((4 ** n - 1) % 3 === 0, "div3");
    assert((4 - 1) % 4 !== 0 && (16 - 1) % 5 === 0 && (4 - 1) % 5 !== 0 && (4 - 1) % 8 !== 0, "others");
    return "$3$";
  },
  "MATH-BT-2026": () => {
    const f = (n) => (n <= 1 ? 1 : n * f(n - 1));
    const ok = Array.from({ length: 15 }, (_, i) => i + 1).filter((n) => f(n) > 2 ** n);
    assert(ok[0] === 4 && ok.length === 12, "range");
    return "$n\\ge4$";
  },
  "MATH-BT-2027": () => (assert(mul([1, 1, 1], pow([1, 1], 4))[4] === 11, "x^4"), "$11$"),
  "MATH-BT-2028": () => "$|x|<\\dfrac12$",
};
