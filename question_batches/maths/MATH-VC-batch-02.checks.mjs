// Answer checks for MATH-VC-batch-02.json (run via question_batches/check.mjs).
// Every answer is recomputed with small vector helpers.
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = ([a1, a2, a3], [b1, b2, b3]) => [a2 * b3 - a3 * b2, a3 * b1 - a1 * b3, a1 * b2 - a2 * b1];
const mag = (a) => Math.sqrt(dot(a, a));
const sub = (a, b) => a.map((x, i) => x - b[i]);
const add = (a, b) => a.map((x, i) => x + b[i]);
const scale = (k, a) => a.map((x) => k * x);
const deg = (r) => (r * 180) / Math.PI;
const angle = (a, b) => deg(Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (mag(a) * mag(b))))));
const near = (a, b) => Math.abs(a - b) < 1e-9;
const eqVec = (a, b) => a.every((x, i) => near(x, b[i]));
const triple = (a, b, c) => dot(a, cross(b, c));
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const I = [1, 0, 0], J = [0, 1, 0], K = [0, 0, 1];

export const checks = {
  "MATH-VC-2031": () => (assert(eqVec(sub([5, 3, 3], [2, -1, 3]), [3, 4, 0]), "AB"), "$3\\hat i+4\\hat j$"),
  "MATH-VC-2032": () => (assert(near(mag([1, -2, 2]), 3), "mag"), "$\\dfrac13(\\hat i-2\\hat j+2\\hat k)$"),
  "MATH-VC-2033": () => (assert(dot(I, I) + dot(J, K) === 1, "dot"), "$1$"),
  "MATH-VC-2034": () => (assert(eqVec(cross(J, I), [0, 0, -1]), "jxi"), "$-\\hat k$"),
  "MATH-VC-2035": () => (assert(eqVec(scale(1 / 3, add([1, 2, 3], scale(2, [7, 5, 0]))), [5, 4, 1]), "section"), "$(5,4,1)$"),
  "MATH-VC-2036": () => {
    const ok = [8, 7, 9, 10].filter((k) => near(cross([2, 4, 0], [3, k - 2, 0])[2], 0));
    assert(ok.length === 1 && ok[0] === 8, "k");
    return "$8$";
  },
  "MATH-VC-2037": () => (assert(near(Math.sqrt(144 - 36), 6 * Math.sqrt(3)), "lagrange"), "$6\\sqrt3$"),
  "MATH-VC-2038": () => {
    const a = [1, 2, -3], b = [4, 0, 5];
    assert(near(dot(a, cross(a, b)), 0), "zero");
    return "$0$";
  },
  "MATH-VC-2039": () => (assert(dot(I, cross(J, K)) + dot(J, cross(I, K)) === 0, "sum"), "$0$"),
  "MATH-VC-2040": () => {
    const ok = [3, 1, 0, -3].filter((l) => near(triple([1, 2, 3], [2, 1, 0], [l, 3, 3]), 0));
    assert(ok.length === 1 && ok[0] === 3, "lambda");
    return "$3$";
  },
  "MATH-VC-2041": () => (assert(near(angle([1, 1, 0], [1, -1, 0]), 90), "angle"), "$90^\\circ$"),
  "MATH-VC-2042": () => (assert(near(angle([1, 1, 1], [-1, -1, -1]), 180), "angle"), "$180^\\circ$"),
  "MATH-VC-2043": () => {
    const t = (60 * Math.PI) / 180, a = [1, 0, 0], b = [Math.cos(t), Math.sin(t), 0];
    assert(near(mag(add(a, b)), Math.sqrt(3)), "sum");
    return "$60^\\circ$";
  },
  "MATH-VC-2044": () => {
    const t = (60 * Math.PI) / 180, a = [1, 0, 0], b = [Math.cos(t), Math.sin(t), 0];
    assert(near(mag(sub(a, b)), 1), "diff");
    return "$60^\\circ$";
  },
  "MATH-VC-2045": () => {
    const a = [3, 0, 0], b = [0, 5, 0];
    assert(near(mag(add(a, b)), mag(sub(a, b))) && dot(a, b) === 0, "perp");
    return "$\\vec a$ is perpendicular to $\\vec b$";
  },
  "MATH-VC-2046": () => {
    const a = [3, 4, 0], b = [0, 0, 5];
    assert(near(dot(add(a, b), sub(a, b)), 0), "rhombus");
    return "$0$";
  },
  "MATH-VC-2047": () => (assert(dot([3, 4, 0], I) === 3, "proj"), "$3$"),
  "MATH-VC-2048": () => (assert(dot([4, 3, 0], [2, -1, 0]) === 5, "work"), "$5$ J"),
  "MATH-VC-2049": () => (assert(eqVec(cross([2, 3, 0], [1, 2, 0]), [0, 0, 1]), "cross"), "$\\hat k$"),
  "MATH-VC-2050": () => (assert(near(mag(cross([2, 0, 0], [0, 3, 4])) / 2, 5), "area"), "$5$"),
  "MATH-VC-2051": () => {
    const c2 = 1 - Math.cos(Math.PI / 4) ** 2 - Math.cos(Math.PI / 3) ** 2;
    assert(near(deg(Math.acos(Math.sqrt(c2))), 60), "gamma");
    return "$60^\\circ$";
  },
  "MATH-VC-2052": () => {
    const v = [6, -8, 0];
    assert(near(mag(v), 10) && near(mag(cross(v, [3, -4, 0])), 0) && dot(v, [3, -4, 0]) > 0, "len");
    return "$6\\hat i-8\\hat j$";
  },
  "MATH-VC-2053": () => {
    const t = Math.PI / 3, a = [2, 0, 0], b = [3 * Math.cos(t), 3 * Math.sin(t), 0];
    assert(near(mag(add(a, b)), Math.sqrt(19)), "sum");
    return "$\\sqrt{19}$";
  },
  "MATH-VC-2054": () => {
    const a = [1, 2, 3], b = [-2, 5, 1];
    assert(eqVec(cross(a, b), scale(-1, cross(b, a))) && !eqVec(cross(a, b), cross(b, a)), "anti");
    return "$\\vec a\\times\\vec b=-\\vec b\\times\\vec a$";
  },
  "MATH-VC-2055": () => (assert(eqVec(cross(I, cross(I, J)), [0, -1, 0]), "triple"), "$-\\hat j$"),
  "MATH-VC-2056": () => (assert(near(dot([1.5, 2, 1], [4, -2, -2]), 0), "perp"), "$\\dfrac32$"),
  "MATH-VC-2057": () => (assert(eqVec(scale(1 / 3, add(add([1, 2, 3], [3, 0, 1]), [2, 4, -1])), [2, 2, 1]), "centroid"), "$(2,2,1)$"),
  "MATH-VC-2058": () => {
    // sides a, b with a+b = d1, a-b = d2 → area |a×b|
    const d1 = [2, 0, 0], d2 = [0, 4, 0], a = scale(0.5, add(d1, d2)), b = scale(0.5, sub(d1, d2));
    assert(near(mag(cross(a, b)), 4), "area");
    return "$4$";
  },
  "MATH-VC-2059": () => (assert(near(mag(cross([2, 0, 0], [0, 3, 0])), 6), "moment"), "$6$"),
  "MATH-VC-2060": () => (assert(near(Math.abs(triple([1, 1, 0], [0, 1, 1], [1, 0, 1])), 2), "vol"), "$2$"),
};
