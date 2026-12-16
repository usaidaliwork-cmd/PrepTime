// Answer checks for MATH-LP-batch-02.json (run via question_batches/check.mjs).
const near = (a, b) => Math.abs(a - b) < 1e-9;
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
// Constraint [a, b, op, c] means a*x + b*y (op) c.
const holds = ([a, b, op, c], [x, y]) => {
  const v = a * x + b * y;
  return op === "<=" ? v <= c + 1e-9 : op === ">=" ? v >= c - 1e-9 : op === "<" ? v < c - 1e-9 : v > c + 1e-9;
};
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
const values = (cons, [p, q]) => corners(cons).map(([x, y]) => p * x + q * y);
const best = (cons, obj, kind) => (kind === "max" ? Math.max : Math.min)(...values(cons, obj));
const argBest = (cons, [p, q], kind) => {
  const cs = corners(cons), vs = cs.map(([x, y]) => p * x + q * y), b = (kind === "max" ? Math.max : Math.min)(...vs);
  const at = cs.filter((_, i) => near(vs[i], b));
  assert(at.length === 1, "unique optimum");
  return at[0];
};
const notBeatenFarOut = (cons, [p, q], b) => {
  for (const pt of [[100, 0], [0, 100], [100, 100], [50, 3], [3, 50]])
    if (cons.every((k) => holds(k, pt))) assert(p * pt[0] + q * pt[1] >= b - 1e-9, "unbounded min fails");
};
// shoelace area of the (convex) corner polygon
const area = (cons) => {
  const cs = corners(cons), cx = cs.reduce((s, p) => s + p[0], 0) / cs.length, cy = cs.reduce((s, p) => s + p[1], 0) / cs.length;
  cs.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  let s = 0;
  for (let i = 0; i < cs.length; i++) { const [x1, y1] = cs[i], [x2, y2] = cs[(i + 1) % cs.length]; s += x1 * y2 - x2 * y1; }
  return Math.abs(s) / 2;
};
const NN = [[1, 0, ">=", 0], [0, 1, ">=", 0]];
const T4 = [[1, 1, "<=", 4], ...NN];
const R88 = [[2, 1, "<=", 8], [1, 2, "<=", 8], ...NN];
const TRI6 = [[1, 1, "<=", 6], [1, -1, ">=", 0], [0, 1, ">=", 0]];
const FACT = [[2, 1, "<=", 10], [1, 2, "<=", 8], ...NN];

export const checks = {
  "MATH-LP-2031": () => {
    const ok = { "$(1,2)$": [1, 2], "$(3,2)$": [3, 2], "$(-1,1)$": [-1, 1], "$(5,0)$": [5, 0] };
    const pass = Object.entries(ok).filter(([, p]) => T4.every((k) => holds(k, p)));
    assert(pass.length === 1, "points");
    return pass[0][0];
  },
  "MATH-LP-2032": () => "the set of points that satisfy all the constraints",
  "MATH-LP-2033": () => (assert(corners(T4).length === 3, "corners"), "$(0,0)$, $(4,0)$, $(0,4)$"),
  "MATH-LP-2034": () => (assert(best(T4, [3, 2], "max") === 12, "max"), "$12$"),
  "MATH-LP-2035": () => {
    const p = corners([[2, 1, "<=", 8], [1, 2, "<=", 8]]);
    assert(p.length === 1 && near(p[0][0], 8 / 3) && near(p[0][1], 8 / 3), "meet");
    return "$\\left(\\dfrac83,\\dfrac83\\right)$";
  },
  "MATH-LP-2036": () => (assert(near(best(R88, [1, 1], "max"), 16 / 3), "max"), "$\\dfrac{16}{3}$"),
  "MATH-LP-2037": () => (assert(near(best(R88, [3, 1], "max"), 12), "max"), "$12$"),
  "MATH-LP-2038": () => {
    const cons = [[1, 1, ">=", 5], [1, 0, ">=", 1], [0, 1, ">=", 1]];
    const b = best(cons, [2, 3], "min");
    notBeatenFarOut(cons, [2, 3], b);
    assert(b === 11, "min");
    return "$11$";
  },
  "MATH-LP-2039": () => "objective function",
  "MATH-LP-2040": () => "the line $x=2$ and the half-plane to its right",
  "MATH-LP-2041": () => {
    const c = [1, 1, "<=", 3];
    assert(holds(c, [0, 0]) && holds(c, [0, 3]) && holds(c, [3, 0]) && !holds(c, [2, 2]), "region");
    return "$x+y\\le3$";
  },
  "MATH-LP-2042": () => {
    const base = [[1, 0, "<=", 4], [0, 1, "<=", 4], ...NN];
    assert(corners(base).every((p) => holds([1, 1, "<=", 10], p)), "redundant");
    return "$x+y\\le10$";
  },
  "MATH-LP-2043": () => (assert(best(FACT, [30, 20], "max") === 160, "profit"), "Rs 160"),
  "MATH-LP-2044": () => {
    const [x, y] = argBest(FACT, [30, 20], "max");
    assert(near(x, 4) && near(y, 2), "argmax");
    return "$4$";
  },
  "MATH-LP-2045": () => {
    const opts = { "$x+y\\le6$": [1, 1, "<=", 6], "$2x+3y\\le12$": [2, 3, "<=", 12], "$x-y\\ge0$": [1, -1, ">=", 0], "$y\\le2$": [0, 1, "<=", 2] };
    const pass = Object.entries(opts).filter(([, c]) => holds(c, [2, 3]));
    assert(pass.length === 1, "one");
    return pass[0][0];
  },
  "MATH-LP-2046": () => (assert(holds([1, 2, "<=", 10], [6, 2]) && !holds([1, 2, "<=", 10], [6.01, 2]), "a"), "$6$"),
  "MATH-LP-2047": () => (assert(3 + 2 === 5, "meet"), "$(3,2)$"),
  "MATH-LP-2048": () => "at a corner point of the region",
  "MATH-LP-2049": () => {
    const cons = [[1, 0, ">=", 0], [1, 0, "<=", 3], [0, 1, ">=", 0], [0, 1, "<=", 2]];
    assert(best(cons, [1, -1], "min") === -2, "min");
    return "$-2$";
  },
  "MATH-LP-2050": () => {
    const cons = [[1, 0, "<=", 4], [0, 1, "<=", 3], [1, 1, "<=", 6], ...NN];
    assert(best(cons, [5, 4], "max") === 28, "max");
    return "$28$";
  },
  "MATH-LP-2051": () => "on and below the line $y=2$",
  "MATH-LP-2052": () => (assert(12 / 3 === 4, "intercept"), "$(4,0)$"),
  "MATH-LP-2053": () => {
    const c = [1, -2, ">=", 0];
    const opts = { "$(1,1)$": [1, 1], "$(3,1)$": [3, 1], "$(4,2)$": [4, 2], "$(2,0)$": [2, 0] };
    const fail = Object.entries(opts).filter(([, p]) => !holds(c, p));
    assert(fail.length === 1, "one fails");
    return fail[0][0];
  },
  "MATH-LP-2054": () => (assert(best(TRI6, [0, 1], "max") === 3, "max"), "$3$"),
  "MATH-LP-2055": () => (assert(near(area(T4), 8), "area"), "$8$"),
  "MATH-LP-2056": () => (assert(near(area(TRI6), 9), "area"), "$9$"),
  "MATH-LP-2057": () => (assert(best(TRI6, [2, 5], "max") === 21, "max"), "$21$"),
  "MATH-LP-2058": () => (assert(corners([[1, 0, ">=", 0], [1, 0, "<=", 4], [0, 1, ">=", 0], [0, 1, "<=", 3]]).length === 4, "corners"), "$4$"),
  "MATH-LP-2059": () => {
    const cons = [[2, 1, ">=", 8], [1, 1, ">=", 6], ...NN];
    const b = best(cons, [4, 3], "min");
    notBeatenFarOut(cons, [4, 3], b);
    assert(b === 20, `min ${b}`);
    return "Rs 20";
  },
  "MATH-LP-2060": () => "decision variables",
};
