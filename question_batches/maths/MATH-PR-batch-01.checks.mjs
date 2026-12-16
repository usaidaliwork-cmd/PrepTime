// Answer checks for MATH-PR-batch-01.json (run via question_batches/check.mjs).
// Counts are verified by brute-force enumeration wherever practical.
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const near = (a, b) => Math.abs(a - b) < 1e-12;

function permutations(arr) {
  if (arr.length <= 1) return [arr];
  return arr.flatMap((x, i) => permutations([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p]));
}
function combinations(arr, k) {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [h, ...t] = arr;
  return [...combinations(t, k - 1).map((c) => [h, ...c]), ...combinations(t, k)];
}
const distinct = (arrs) => new Set(arrs.map((a) => a.join(","))).size;
const dice2 = [];
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) dice2.push([a, b]);
const range = (n) => Array.from({ length: n }, (_, i) => i);

export const checks = {
  "MATH-PR-2001": () => (assert(permutations(range(5)).length === 120, "5!"), "$120$"),
  "MATH-PR-2002": () => (assert(combinations(range(6), 2).length === 15, "6C2"), "$15$"),
  "MATH-PR-2003": () => {
    let n = 0;
    for (const a of range(8)) for (const b of range(8)) for (const c of range(8)) if (a !== b && b !== c && a !== c) n++;
    assert(n === 336, `8P3 ${n}`);
    return "$336$";
  },
  "MATH-PR-2004": () => (assert(distinct(permutations([..."LEVEL"])) === 30, "LEVEL"), "$30$"),
  "MATH-PR-2005": () => (assert(distinct(permutations([..."BANANA"])) === 60, "BANANA"), "$60$"),
  "MATH-PR-2006": () => {
    const diag = combinations(range(10), 2).filter(([a, b]) => Math.abs(a - b) !== 1 && Math.abs(a - b) !== 9).length;
    assert(diag === 35, `diag ${diag}`);
    return "$35$";
  },
  "MATH-PR-2007": () => {
    // count seatings up to rotation: canonical form = rotation starting with person 0
    const canon = new Set(permutations(range(7)).map((p) => { const i = p.indexOf(0); return [...p.slice(i), ...p.slice(0, i)].join(","); }));
    assert(canon.size === 720, `circ ${canon.size}`);
    return "$720$";
  },
  "MATH-PR-2008": () => (assert(combinations(range(5), 3).length * combinations(range(4), 2).length === 60, "committee"), "$60$"),
  "MATH-PR-2009": () => {
    const n = permutations(range(5)).filter((p) => Math.abs(p.indexOf(0) - p.indexOf(1)) === 1).length;
    assert(n === 48, `together ${n}`);
    return "$48$";
  },
  "MATH-PR-2010": () => {
    const n = permutations(range(5)).filter((p) => Math.abs(p.indexOf(0) - p.indexOf(1)) !== 1).length;
    assert(n === 72, `apart ${n}`);
    return "$72$";
  },
  "MATH-PR-2011": () => {
    let n = 0;
    for (const p of permutations([1, 2, 3, 4, 5])) n += 1; // each 5-perm's first 4 digits: 120 perms map 1-1 to 4-digit numbers
    const set = new Set(permutations([1, 2, 3, 4, 5]).map((p) => p.slice(0, 4).join("")));
    assert(set.size === 120 && n === 120, "4-digit");
    return "$120$";
  },
  "MATH-PR-2012": () => {
    const set = new Set(permutations([1, 2, 3, 4, 5]).map((p) => p.slice(0, 3).join("")).filter((s) => Number(s) % 2 === 0));
    assert(set.size === 24, `even ${set.size}`);
    return "$24$";
  },
  "MATH-PR-2013": () => (assert(near(dice2.filter(([a, b]) => a + b === 7).length / 36, 1 / 6), "sum7"), "$\\dfrac16$"),
  "MATH-PR-2014": () => (assert(["HH", "HT", "TH", "TT"].filter((s) => s.includes("H")).length === 3, "coins"), "$\\dfrac34$"),
  "MATH-PR-2015": () => {
    const deck = [];
    for (const s of ["H", "D", "C", "S"]) for (let r = 1; r <= 13; r++) deck.push([s, r]);
    const n = deck.filter(([s, r]) => s === "H" || r === 13).length;
    assert(near(n / 52, 4 / 13), `cards ${n}`);
    return "$\\dfrac{4}{13}$";
  },
  "MATH-PR-2016": () => {
    let n = 0;
    for (let m = 0; m < 8; m++) if ([0, 1, 2].filter((i) => (m >> i) & 1).length === 2) n++;
    assert(n === 3, "two heads");
    return "$\\dfrac38$";
  },
  "MATH-PR-2017": () => (assert(near(0.5 + 0.4 - 0.5 * 0.4, 0.7), "union"), "$0.7$"),
  "MATH-PR-2018": () => (assert(near(0.6 - 0.25, 0.35), "B"), "$0.35$"),
  "MATH-PR-2019": () => {
    const balls = ["R", "R", "R", "R", "R", "B", "B", "B"];
    const pairs = combinations(range(8), 2);
    const n = pairs.filter(([a, b]) => balls[a] === "R" && balls[b] === "R").length;
    assert(near(n / pairs.length, 5 / 14), `both red ${n}/${pairs.length}`);
    return "$\\dfrac{5}{14}$";
  },
  "MATH-PR-2020": () => {
    const balls = ["R", "R", "R", "R", "R", "B", "B", "B"];
    const pairs = combinations(range(8), 2);
    const n = pairs.filter(([a, b]) => balls[a] !== balls[b]).length;
    assert(near(n / pairs.length, 15 / 28), `mixed ${n}`);
    return "$\\dfrac{15}{28}$";
  },
  "MATH-PR-2021": () => (assert(combinations(range(10), 2).length === 45, "nC2"), "$10$"),
  "MATH-PR-2022": () => (assert(8 * 7 === 56, "nP2"), "$8$"),
  "MATH-PR-2023": () => (assert(combinations(range(10), 3).length === combinations(range(10), 7).length, "nCr"), "$10$"),
  "MATH-PR-2024": () => {
    let n = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) if (a === 6 || b === 6 || c === 6) n++;
    assert(n === 91, `six ${n}`);
    return "$\\dfrac{91}{216}$";
  },
  "MATH-PR-2025": () => "$\\dfrac58$",
  "MATH-PR-2026": () => {
    const n = combinations(range(10), 4).filter((c) => c.includes(0)).length;
    assert(n === 84, `incl ${n}`);
    return "$84$";
  },
  "MATH-PR-2027": () => (assert(distinct(permutations([..."MATHS"]).filter((p) => p[0] === "M")) === 24, "M first"), "$24$"),
  "MATH-PR-2028": () => (assert(near(dice2.filter(([a, b]) => a + b >= 10).length / 36, 1 / 6), "sum10"), "$\\dfrac16$"),
  "MATH-PR-2029": () => (assert(near(3 / (3 + 5), 0.375), "odds"), "$\\dfrac38$"),
  "MATH-PR-2030": () => {
    let n = 0;
    for (const a of range(5)) for (const b of range(5)) for (const c of range(5)) n += a + b + c >= 0 ? 1 : 0;
    assert(n === 125, `prizes ${n}`);
    return "$125$";
  },
};
