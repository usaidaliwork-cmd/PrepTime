// Answer checks for MATH-PR-batch-02.json (run via question_batches/check.mjs).
// Counts are verified by brute-force enumeration wherever practical.
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const near = (a, b) => Math.abs(a - b) < 1e-12;
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const C = (n, r) => fact(n) / (fact(r) * fact(n - r));
const P = (n, r) => fact(n) / fact(n - r);
function permutations(arr) {
  if (arr.length <= 1) return [arr];
  return arr.flatMap((x, i) => permutations([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p]));
}
const distinct = (arrs) => new Set(arrs.map((a) => a.join(""))).size;
const dice2 = [];
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) dice2.push([a, b]);

export const checks = {
  "MATH-PR-2031": () => (assert(fact(9) / fact(8) === 9 && fact(10) / fact(9) !== 9, "n"), "$9$"),
  "MATH-PR-2032": () => (assert(fact(8) / (fact(6) * fact(2)) === 28, "ratio"), "$28$"),
  "MATH-PR-2033": () => (assert(C(14, 11) === 364, "C"), "$364$"),
  "MATH-PR-2034": () => (assert(distinct(permutations([..."APPLE"])) === 60, "APPLE"), "$60$"),
  "MATH-PR-2035": () => (assert(fact(9) / 8 === 45360, "COMMITTEE"), "$45360$"),
  "MATH-PR-2036": () => {
    // brute force on the 8 distinct letters: vowels contiguous
    const vowels = new Set([..."EUAIO"]);
    const n = permutations([..."EQUATION"]).filter((p) => {
      const idx = p.map((c, i) => (vowels.has(c) ? i : -1)).filter((i) => i >= 0);
      return idx[idx.length - 1] - idx[0] === 4;
    }).length;
    assert(n === 2880, `n ${n}`);
    return "$2880$";
  },
  "MATH-PR-2037": () => (assert(C(8, 2) === 28, "lines"), "$28$"),
  "MATH-PR-2038": () => (assert(C(10, 3) - C(4, 3) === 116, "triangles"), "$116$"),
  "MATH-PR-2039": () => {
    // count necklaces up to rotation and reflection by canonical forms
    const canon = (p) => {
      const forms = [];
      for (const q of [p, [...p].reverse()]) for (let i = 0; i < q.length; i++) forms.push([...q.slice(i), ...q.slice(0, i)].join(""));
      return forms.sort()[0];
    };
    const n = new Set(permutations([..."abcde"]).map(canon)).size;
    assert(n === 12, `n ${n}`);
    return "$12$";
  },
  "MATH-PR-2040": () => (assert(dice2.filter(([a, b]) => a + b === 8).length === 5, "sum8"), "$\\dfrac{5}{36}$"),
  "MATH-PR-2041": () => (assert(dice2.filter(([a, b]) => a === b).length === 6, "doublet"), "$\\dfrac16$"),
  "MATH-PR-2042": () => {
    let n = 0;
    for (let m = 0; m < 16; m++) if (m > 0) n++;
    assert(n === 15, "heads");
    return "$\\dfrac{15}{16}$";
  },
  "MATH-PR-2043": () => {
    const s8 = dice2.filter(([a, b]) => a + b === 8), with3 = s8.filter(([a, b]) => a === 3 || b === 3);
    assert(s8.length === 5 && with3.length === 2, "cond");
    return "$\\dfrac25$";
  },
  "MATH-PR-2044": () => (assert(near(0.2 / 0.5, 0.4), "cond"), "$0.4$"),
  "MATH-PR-2045": () => {
    let n = 0;
    for (let m = 0; m < 16; m++) if ([0, 1, 2, 3].filter((i) => (m >> i) & 1).length === 2) n++;
    assert(n === 6, "two heads");
    return "$\\dfrac38$";
  },
  "MATH-PR-2046": () => (assert(near((4 / 52) * (3 / 51), 1 / 221), "aces"), "$\\dfrac{1}{221}$"),
  "MATH-PR-2047": () => (assert(near(6 / 52, 3 / 26), "red face"), "$\\dfrac{3}{26}$"),
  "MATH-PR-2048": () => {
    // extra two days start on day d (0=Sun..6=Sat): days d and d+1
    const n = [0, 1, 2, 3, 4, 5, 6].filter((d) => d === 0 || (d + 1) % 7 === 0).length;
    assert(n === 2, "pairs");
    return "$\\dfrac27$";
  },
  "MATH-PR-2049": () => (assert(C(7, 3) + C(7, 2) === C(8, 3) && C(8, 3) === 56, "pascal"), "$56$"),
  "MATH-PR-2050": () => {
    const ok = [7, 6, 8, 5].filter((n) => P(n, 4) === 20 * P(n, 2));
    assert(ok.length === 1 && ok[0] === 7, "n");
    return "$7$";
  },
  "MATH-PR-2051": () => "$1$",
  "MATH-PR-2052": () => (assert(near((1 / 2) * (2 / 3), 1 / 3), "neither"), "$\\dfrac13$"),
  "MATH-PR-2053": () => (assert(near(1 - 0.4 * 0.4, 0.84), "hit"), "$0.84$"),
  "MATH-PR-2054": () => {
    const n = permutations(["B1", "B2", "B3", "G1", "G2"]).filter((p) => p[0][0] === "G" && p[4][0] === "G").length;
    assert(n === 12, `n ${n}`);
    return "$12$";
  },
  "MATH-PR-2055": () => {
    let n = 0;
    for (let x = 100; x <= 999; x++) if (new Set(String(x)).size === 3) n++;
    assert(n === 648, `n ${n}`);
    return "$648$";
  },
  "MATH-PR-2056": () => (assert(C(4, 2) === 6, "C"), "$6$"),
  "MATH-PR-2057": () => (assert(2 ** 4 - 1 === 15, "subsets"), "$15$"),
  "MATH-PR-2058": () => {
    let n = 0;
    for (let x = 10; x <= 99; x++) if (x % 5 === 0) n++;
    assert(n === 18 && near(n / 90, 0.2), "div5");
    return "$\\dfrac15$";
  },
  "MATH-PR-2059": () => {
    const n = permutations([0, 1, 2, 3]).filter((p) => p.every((x, i) => x === i)).length;
    assert(n === 1 && permutations([0, 1, 2, 3]).length === 24, "letters");
    return "$\\dfrac{1}{24}$";
  },
  "MATH-PR-2060": () => (assert(near(4 / 12, 1 / 3), "king"), "$\\dfrac13$"),
};
