// Answer checks for MATH-SS-batch-01.json (run via question_batches/check.mjs).
// Series are summed term by term wherever possible.
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
const sum = (arr) => arr.reduce((a, b) => a + b, 0);

export const checks = {
  "MATH-SS-2001": () => (assert(seq(20, (k) => 3 + 4 * (k - 1))[19] === 79, "a20"), "$79$"),
  "MATH-SS-2002": () => (assert(sum(seq(20, (k) => 3 + 4 * (k - 1))) === 820, "S20"), "$820$"),
  "MATH-SS-2003": () => {
    const d = (32 - 17) / 5, a = 17 - 4 * d;
    assert(a + 9 * d === 32 && a + 19 * d === 62, "a20");
    return "$62$";
  },
  "MATH-SS-2004": () => {
    const s = [];
    for (let x = 5; x <= 98; x += 3) s.push(x);
    assert(s.length === 32 && s.at(-1) === 98, "n");
    return "$32$";
  },
  "MATH-SS-2005": () => {
    let s = 0;
    for (let x = 10; x <= 99; x++) if (x % 7 === 0) s += x;
    assert(s === 728, `sum ${s}`);
    return "$728$";
  },
  "MATH-SS-2006": () => (assert((4 + 16) / 2 === 10, "A"), "$10$"),
  "MATH-SS-2007": () => (assert(Math.sqrt(64) === 8, "G"), "$8$"),
  "MATH-SS-2008": () => (assert(near((2 * 4 * 16) / 20, 6.4), "H"), "$6.4$"),
  "MATH-SS-2009": () => {
    for (const [a, b] of [[4, 16], [1, 9], [2, 3]]) {
      const A = (a + b) / 2, G = Math.sqrt(a * b), H = (2 * a * b) / (a + b);
      assert(near(G * G, A * H) && A > G && G > H, "means");
    }
    return "$G^2=AH$ and $A>G>H$";
  },
  "MATH-SS-2010": () => (assert(seq(6, (k) => 2 * 3 ** (k - 1))[5] === 486, "a6"), "$486$"),
  "MATH-SS-2011": () => (assert(sum(seq(10, (k) => 2 ** (k - 1))) === 1023, "S"), "$1023$"),
  "MATH-SS-2012": () => (assert(near(sum(seq(80, (k) => 8 * 0.5 ** (k - 1))), 16), "Sinf"), "$16$"),
  "MATH-SS-2013": () => (assert(near(sum(seq(10, (k) => 36 / 100 ** k)), 4 / 11), "frac"), "$\\dfrac{4}{11}$"),
  "MATH-SS-2014": () => (assert(near(8 / (1 - 1 / 3), 12), "r"), "$\\dfrac13$"),
  "MATH-SS-2015": () => {
    const nums = [2, 5, 8];
    assert(sum(nums) === 15 && nums[0] * nums[1] * nums[2] === 80 && nums[1] - nums[0] === nums[2] - nums[1], "AP");
    return "$8$";
  },
  "MATH-SS-2016": () => {
    for (const r of [2, 0.5, -3]) assert(near((6 / r) * 6 * (6 * r), 216), "GP");
    return "$6$";
  },
  "MATH-SS-2017": () => (assert(sum(seq(50, (k) => k)) === 1275, "S"), "$1275$"),
  "MATH-SS-2018": () => (assert(sum(seq(10, (k) => 2 * k + 1)) === 120, "S"), "$120$"),
  "MATH-SS-2019": () => (assert(sum(seq(5, (k) => k * (k + 1))) === 70, "S"), "$70$"),
  "MATH-SS-2020": () => (assert(near(sum(seq(99, (k) => 1 / (k * (k + 1)))), 0.99), "S"), "$\\dfrac{99}{100}$"),
  "MATH-SS-2021": () => {
    const ok = [3, 1, -3, 2].filter((x) => 2 * (3 * x) === x + 1 + (4 * x + 2));
    assert(ok.length === 1 && ok[0] === 3, "x");
    return "$3$";
  },
  "MATH-SS-2022": () => {
    const ok = [-4, 4, 1].filter((k) => (2 * k + 2) ** 2 === k * (3 * k + 3));
    assert(ok.length === 1 && ok[0] === -4, "k");
    return "$-4$";
  },
  "MATH-SS-2023": () => (assert(near(1 / (2 + 3 * 2), 1 / 8), "next"), "$\\dfrac18$"),
  "MATH-SS-2024": () => {
    assert([1, 1 / 3, 1 / 5, 1 / 7].every((t, i) => near(t, 1 / (2 * (i + 1) - 1))), "nth");
    return "$\\dfrac{1}{2n-1}$";
  },
  "MATH-SS-2025": () => {
    const d = (50 - 2) / 16;
    assert(sum(seq(17, (k) => 2 + (k - 1) * d)) === 442, "S");
    return "$442$";
  },
  "MATH-SS-2026": () => {
    const r = Math.cbrt(192 / 24), a = 24 / r ** 3;
    assert(near(a, 3), "a");
    return "$3$";
  },
  "MATH-SS-2027": () => {
    let s = 0, n = 0;
    while (s < 765) s += 3 * 2 ** n++;
    assert(s === 765 && n === 8, "n");
    return "$8$";
  },
  "MATH-SS-2028": () => (assert(near(sum(seq(80, (k) => (-0.5) ** (k - 1))), 2 / 3), "S"), "$\\dfrac23$"),
};
