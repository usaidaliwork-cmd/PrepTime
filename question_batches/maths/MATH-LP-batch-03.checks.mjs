// Answer checks for MATH-LP-batch-03.json (run via question_batches/check.mjs).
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

const pick = (cands, v) => {
  const ok = Object.entries(cands).filter(([, x]) => near(x, v));
  assert(ok.length === 1, `${ok.length} options match ${v}`);
  return ok[0][0];
};
const sameSet = (A, B) => A.length === B.length && A.every((p) => B.some((q) => near(p[0], q[0]) && near(p[1], q[1])));
const R1 = [[1, 2, "<=", 10], [3, 1, "<=", 15], ...NN];
const R2 = [[1, 1, ">=", 4], [1, 3, ">=", 6], ...NN];
const R3 = [[1, 0, "<=", 5], [0, 1, "<=", 4], [1, 1, "<=", 7], ...NN];
const BAKE = [[2, 1, "<=", 12], [1, 1, "<=", 8], ...NN];

export const checks = {
  "MATH-LP-2061": () => "$x\\ge0$",
  "MATH-LP-2062": () => {
    const cons = [[1, 2, "<=", 8], ...NN];
    const P = { "$(3,3)$": [3, 3], "$(2,3)$": [2, 3], "$(4,2)$": [4, 2], "$(0,4)$": [0, 4] };
    const out = Object.entries(P).filter(([, p]) => !cons.every((k) => holds(k, p)));
    assert(out.length === 1, "one outside");
    return out[0][0];
  },
  "MATH-LP-2063": () => pick({ "$17$": 17, "$15$": 15, "$10$": 10, "$25$": 25 }, best(R1, [2, 3], "max")),
  "MATH-LP-2064": () => {
    const p = argBest(R1, [2, 3], "max");
    assert(near(p[0], 4) && near(p[1], 3), "meet");
    return "$(4,3)$";
  },
  "MATH-LP-2065": () => {
    const cs = corners(R1), vs = cs.map(([x, y]) => 3 * x + y), b = Math.max(...vs);
    const at = cs.filter((_, i) => near(vs[i], b));
    assert(sameSet(at, [[5, 0], [4, 3]]), "tie");
    return "at every point of the segment joining $(5,0)$ and $(4,3)$";
  },
  "MATH-LP-2066": () => pick({ "$20$": 20, "$16$": 16, "$5$": 5, "$40$": 40 }, best(R1, [1, 4], "max")),
  "MATH-LP-2067": () => {
    const b = best(R2, [2, 3], "min");
    notBeatenFarOut(R2, [2, 3], b);
    return pick({ "$9$": 9, "$12$": 12, "$8$": 8, "$6$": 6 }, b);
  },
  "MATH-LP-2068": () => {
    const b = best(R2, [1, 2], "min");
    notBeatenFarOut(R2, [1, 2], b);
    return pick({ "$5$": 5, "$6$": 6, "$4$": 4, "$8$": 8 }, b);
  },
  "MATH-LP-2069": () => (assert(R2.every((k) => holds(k, [100, 100])), "unbounded"), "unbounded"),
  "MATH-LP-2070": () => (assert([10, 100, 1000].every((n) => R2.every((k) => holds(k, [n, 0]))), "grows"), "has no maximum value"),
  "MATH-LP-2071": () => pick({ "$5$": 5, "$4$": 4, "$3$": 3, "$6$": 6 }, corners(R3).length),
  "MATH-LP-2072": () => pick({ "$12$": 12, "$10$": 10, "$14$": 14, "$7$": 7 }, best(R3, [2, 1], "max")),
  "MATH-LP-2073": () => pick({ "$15$": 15, "$12$": 12, "$21$": 21, "$11$": 11 }, best(R3, [1, 3], "max")),
  "MATH-LP-2074": () => pick({ "$18$": 18, "$20$": 20, "$16$": 16, "$24.5$": 24.5 }, area(R3)),
  "MATH-LP-2075": () => "$x\\ge3$",
  "MATH-LP-2076": () => {
    const P = { "$(1,3)$": [1, 3], "$(3,1)$": [3, 1], "$(0,0)$": [0, 0], "$(2,3)$": [2, 3] };
    const on = Object.entries(P).filter(([, [x, y]]) => near(y, 2 * x + 1));
    assert(on.length === 1, "one on line");
    return on[0][0];
  },
  "MATH-LP-2077": () => {
    const cons = [[1, 1, "<=", 4], [1, -1, ">=", 0], [0, 1, ">=", 0]];
    assert(sameSet(corners(cons), [[0, 0], [4, 0], [2, 2]]), "corners");
    return "$(0,0)$, $(4,0)$, $(2,2)$";
  },
  "MATH-LP-2078": () => {
    // (4,2) meets "Maths twice Physics" exactly; (1,2) should fail it
    const c = [[1, 1, "<=", 6], [1, -2, ">=", 0], ...NN];
    assert(c.every((k) => holds(k, [4, 2])) && !c.every((k) => holds(k, [1, 2])), "constraints");
    return "$x+y\\le6$, $x\\ge2y$, $x\\ge0$, $y\\ge0$";
  },
  "MATH-LP-2079": () => pick({ "Rs 360": 360, "Rs 320": 320, "Rs 300": 300, "Rs 400": 400 }, best(BAKE, [50, 40], "max")),
  "MATH-LP-2080": () => {
    const p = argBest(BAKE, [50, 60], "max");
    assert(near(p[0], 0) && near(p[1], 8), "plan");
    assert(!BAKE.every((k) => holds(k, [4, 8])), "4 and 8 infeasible");
    return "8 pies and no cakes";
  },
  "MATH-LP-2081": () => (assert(!holds([2, 3, ">=", 6], [0, 0]), "origin"), "No, because $0\\ge6$ is false"),
  "MATH-LP-2082": () => pick({ "$3$": 3, "$6$": 6, "$5$": 5, "$1.5$": 1.5 }, area([[3, 2, "<=", 6], ...NN])),
  "MATH-LP-2083": () => {
    const cons = [[1, 1, ">=", 3], [2, 1, ">=", 4], ...NN], b = best(cons, [4, 1], "min");
    notBeatenFarOut(cons, [4, 1], b);
    return pick({ "$4$": 4, "$6$": 6, "$12$": 12, "$3$": 3 }, b);
  },
  "MATH-LP-2084": () => {
    const ok = [3, 2, 0.5, 4].filter((k) => near(5 * k, 4 * k + 3) && near(best(R1, [k, 1], "max"), 5 * k));
    assert(ok.length === 1 && ok[0] === 3, "k");
    return "$3$";
  },
  "MATH-LP-2085": () => pick({ "$18$": 18, "$9$": 9, "$54$": 54, "$15$": 15 }, Math.max(12, 18, 9, 15)),
  "MATH-LP-2086": () => {
    const cons = [[1, 1, "<=", 5], [1, -1, "<=", 1], ...NN];
    const P = { "$(2,2)$": [2, 2], "$(4,1)$": [4, 1], "$(3,3)$": [3, 3], "$(5,0)$": [5, 0] };
    const ok = Object.entries(P).filter(([, p]) => cons.every((k) => holds(k, p)));
    assert(ok.length === 1, "one feasible");
    return ok[0][0];
  },
  "MATH-LP-2087": () => {
    const cons = [[1, 1, "<=", 5], [1, -1, "<=", 1], [0, 1, "<=", 3], ...NN];
    return pick({ "$8$": 8, "$7$": 7, "$10$": 10, "$6$": 6 }, best(cons, [1, 2], "max"));
  },
  "MATH-LP-2088": () => "$x^2+y\\le4$",
  "MATH-LP-2089": () => {
    const cons = [[1, 0, ">=", 1], [0, 1, ">=", 2], [1, 1, "<=", 6]];
    return pick({ "$9$": 9, "$16$": 16, "$7$": 7, "$6$": 6 }, best(cons, [3, 2], "max") - best(cons, [3, 2], "min"));
  },
  "MATH-LP-2090": () => {
    const cons = [[1, 1, "<=", 3], [1, 0, ">=", 4], [0, 1, ">=", 0]];
    assert(corners(cons).length === 0, "empty");
    for (let x = 0; x <= 10; x += 0.5) for (let y = 0; y <= 10; y += 0.5) assert(!cons.every((k) => holds(k, [x, y])), "found point");
    return "empty (there is no feasible point)";
  },
};
