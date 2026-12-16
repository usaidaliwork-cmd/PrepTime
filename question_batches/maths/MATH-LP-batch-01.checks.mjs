// Answer checks for MATH-LP-batch-01.json (run via question_batches/check.mjs).
const near = (a, b) => Math.abs(a - b) < 1e-9;
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

// Constraint [a, b, op, c] means a*x + b*y (op) c, op one of "<=", ">=", "<", ">".
const holds = ([a, b, op, c], [x, y]) => {
  const v = a * x + b * y;
  return op === "<=" ? v <= c + 1e-9 : op === ">=" ? v >= c - 1e-9 : op === "<" ? v < c - 1e-9 : v > c + 1e-9;
};
// Corner points: intersections of every pair of boundary lines that satisfy all constraints.
function corners(cons) {
  const pts = [];
  for (let i = 0; i < cons.length; i++)
    for (let j = i + 1; j < cons.length; j++) {
      const [a1, b1, , c1] = cons[i], [a2, b2, , c2] = cons[j];
      const det = a1 * b2 - a2 * b1;
      if (Math.abs(det) < 1e-12) continue;
      const p = [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
      if (cons.every((k) => holds(k, p)) && !pts.some((q) => near(q[0], p[0]) && near(q[1], p[1]))) pts.push(p);
    }
  return pts;
}
const optimum = (cons, [p, q], kind) => {
  const vals = corners(cons).map(([x, y]) => p * x + q * y);
  assert(vals.length > 0, "no corners");
  return kind === "max" ? Math.max(...vals) : Math.min(...vals);
};
// For unbounded regions: check the value is not beaten far out along a few directions.
const notBeatenFarOut = (cons, [p, q], best) => {
  for (const pt of [[100, 0], [0, 100], [100, 100], [50, 3], [3, 50]])
    if (cons.every((k) => holds(k, pt))) assert(p * pt[0] + q * pt[1] >= best - 1e-9, "unbounded min fails");
};
const NN = [[1, 0, ">=", 0], [0, 1, ">=", 0]];

export const checks = {
  "MATH-LP-2001": () => {
    const c = [2, 3, "<=", 6];
    assert(holds(c, [1, 1]) && ![[2, 1], [3, 1], [0, 3]].some((p) => holds(c, p)), "points");
    return "$(1,1)$";
  },
  "MATH-LP-2002": () => "the first quadrant (with its boundary axes)",
  "MATH-LP-2003": () => "a broken (dashed) line, because points on it are not included",
  "MATH-LP-2004": () => (assert(!holds([1, 1, ">", 4], [0, 0]), "origin"), "The origin does not lie in it"),
  "MATH-LP-2005": () => (assert(near(optimum([[1, 1, "<=", 4], ...NN], [3, 2], "max"), 12), "max"), "$12$"),
  "MATH-LP-2006": () => (assert(near(optimum([[1, 1, "<=", 4], ...NN], [2, 5], "max"), 20), "max"), "$20$"),
  "MATH-LP-2007": () => (assert(near(optimum([[1, 1, "<=", 4], [1, 3, "<=", 6], ...NN], [3, 2], "max"), 12), "max"), "$12$"),
  "MATH-LP-2008": () => (assert(near(optimum([[1, 1, "<=", 4], [1, 3, "<=", 6], ...NN], [1, 2], "max"), 5), "max"), "$5$"),
  "MATH-LP-2009": () => "at corner points of the region",
  "MATH-LP-2010": () => {
    const cons = [[1, 1, ">=", 3], [1, 0, ">=", 1], [0, 1, ">=", 0]];
    const best = optimum(cons, [2, 3], "min");
    assert(near(best, 6), `min ${best}`);
    notBeatenFarOut(cons, [2, 3], best);
    return "$6$";
  },
  "MATH-LP-2011": () => {
    for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) assert(!(x + y <= 2 && x + y >= 5), "feasible point");
    return "empty: no point satisfies both";
  },
  "MATH-LP-2012": () => (assert(1 < 2 * 1 + 1 && !(5 < 2 * 1 + 1), "below"), "$y<2x+1$"),
  "MATH-LP-2013": () => (assert(near(optimum([[2, 1, "<=", 10], [1, 1, "<=", 8], ...NN], [40, 30], "max"), 260), "max"), "Rs 260"),
  "MATH-LP-2014": () => "the linear function to be maximised or minimised",
  "MATH-LP-2015": () => (assert(2 * 3 + 0 === 6 && 0 + 6 === 6, "intercepts"), "$(3,0)$ and $(0,6)$"),
  "MATH-LP-2016": () => (assert(near(optimum([[1, 2, "<=", 8], [3, 2, "<=", 12], ...NN], [1, 1], "max"), 5), "max"), "$5$"),
  "MATH-LP-2017": () => {
    const cons = [[1, 3, ">=", 3], [1, 1, ">=", 2], ...NN];
    const best = optimum(cons, [3, 5], "min");
    assert(near(best, 7), `min ${best}`);
    notBeatenFarOut(cons, [3, 5], best);
    return "$7$";
  },
  "MATH-LP-2018": () => {
    const cs = corners([[1, 1, "<=", 5], [1, 0, "<=", 3], ...NN]);
    const has = (x, y) => cs.some((p) => near(p[0], x) && near(p[1], y));
    assert(has(3, 2) && !has(5, 0) && !has(2, 3) && !has(3, 5), "corners");
    return "$(3,2)$";
  },
  "MATH-LP-2019": () => (assert(near(optimum([[1, 1, "<=", 5], [1, 0, "<=", 3], ...NN], [4, 1], "max"), 14), "max"), "$14$"),
  "MATH-LP-2020": () => "non-negative constraints",
  "MATH-LP-2021": () => {
    const p = 1, q = 1;
    assert(near(2 * p + 4 * q, 5 * p + q), "equal");
    return "$p=q$";
  },
  "MATH-LP-2022": () => {
    const c = [3, -4, ">=", 12];
    assert(holds(c, [5, 0]) && ![[0, 0], [2, -1], [1, -2]].some((p) => holds(c, p)), "points");
    return "$(5,0)$";
  },
  "MATH-LP-2023": () => (assert(near(optimum([[1, 1, "<=", 6], [1, -1, ">=", 2], [0, 1, ">=", 0]], [1, 3], "max"), 10), "max"), "$10$"),
  "MATH-LP-2024": () => "any point that satisfies all the constraints",
  "MATH-LP-2025": () => "the half-plane to the left of the $y$-axis, including the $y$-axis",
  "MATH-LP-2026": () => (assert(near(optimum([[1, 1, "<=", 4], ...NN], [1, -1], "min"), -4), "min"), "$-4$"),
  "MATH-LP-2027": () => {
    const cons = [[2, 1, ">=", 8], [1, 1, ">=", 6], ...NN];
    const best = optimum(cons, [5, 3], "min");
    assert(near(best, 22), `min ${best}`);
    notBeatenFarOut(cons, [5, 3], best);
    return "Rs 22";
  },
  "MATH-LP-2028": () => "infinitely many optimal solutions",
  "MATH-LP-2029": () => "$x+y\\le20$",
  "MATH-LP-2030": () => (assert(near(2 * 3 - 5 * 2 + 4, 0), "on line"), "No, it lies on the boundary line"),
};
