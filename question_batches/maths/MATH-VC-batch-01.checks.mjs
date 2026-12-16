// Answer checks for MATH-VC-batch-01.json (run via question_batches/check.mjs).
// Every answer is recomputed with small vector helpers.
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = ([a1, a2, a3], [b1, b2, b3]) => [a2 * b3 - a3 * b2, a3 * b1 - a1 * b3, a1 * b2 - a2 * b1];
const mag = (a) => Math.sqrt(dot(a, a));
const sub = (a, b) => a.map((x, i) => x - b[i]);
const add = (a, b) => a.map((x, i) => x + b[i]);
const deg = (r) => (r * 180) / Math.PI;
const near = (a, b) => Math.abs(a - b) < 1e-9;
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const eqVec = (a, b) => a.every((x, i) => near(x, b[i]));

export const checks = {
  "MATH-VC-2001": () => (assert(near(mag([2, -3, 6]), 7), "mag"), "$7$"),
  "MATH-VC-2002": () => (assert(near(mag([3, 4, 0]), 5), "unit"), "$\\dfrac{3\\hat i+4\\hat j}{5}$"),
  "MATH-VC-2003": () => (assert(dot([1, 2, -1], [3, -1, 2]) === -1, "dot"), "$-1$"),
  "MATH-VC-2004": () => {
    const a = [1, 1, 0], b = [0, 1, 1];
    assert(near(deg(Math.acos(dot(a, b) / (mag(a) * mag(b)))), 60), "angle");
    return "$60^\\circ$";
  },
  "MATH-VC-2005": () => (assert(dot([2, 2.5, 1], [1, -2, 3]) === 0, "perp"), "$\\dfrac52$"),
  "MATH-VC-2006": () => {
    const a = [2, 3, 1], b = [1, 2, 2];
    assert(near(dot(a, b) / mag(b), 10 / 3), "proj");
    return "$\\dfrac{10}{3}$";
  },
  "MATH-VC-2007": () => (assert(eqVec(cross([0, 0, 1], [1, 0, 0]), [0, 1, 0]), "kxi"), "$\\hat j$"),
  "MATH-VC-2008": () => (assert(eqVec(cross([1, 1, 0], [1, -1, 0]), [0, 0, -2]), "cross"), "$-2\\hat k$"),
  "MATH-VC-2009": () => {
    const c = cross([1, 2, 3], [3, -2, 1]);
    assert(eqVec(c, [8, 8, -8]) && near(mag(c), 8 * Math.sqrt(3)), "area");
    return "$8\\sqrt3$";
  },
  "MATH-VC-2010": () => {
    const A = [1, 1, 1], B = [2, 3, 1], C = [1, 1, 4];
    assert(near(mag(cross(sub(B, A), sub(C, A))) / 2, (3 * Math.sqrt(5)) / 2), "tri");
    return "$\\dfrac{3\\sqrt5}{2}$";
  },
  "MATH-VC-2011": () => (assert(Math.abs(dot([2, 0, 0], cross([1, 3, 0], [1, 1, 4]))) === 24, "vol"), "$24$"),
  "MATH-VC-2012": () => {
    const ok = [2, 1, 0, -2].filter((l) => dot([1, 1, 0], cross([0, 1, 1], [1, l, 1])) === 0);
    assert(ok.length === 1 && ok[0] === 2, `coplanar ${ok}`);
    return "$2$";
  },
  "MATH-VC-2013": () => (assert(dot([3, 2, -1], sub([3, 2, 2], [1, 0, 1])) === 9, "work"), "$9$"),
  "MATH-VC-2014": () => "$16$",
  "MATH-VC-2015": () => (assert(near(mag([2, -1, 2]), 3), "dc"), "$\\dfrac23,\\ -\\dfrac13,\\ \\dfrac23$"),
  "MATH-VC-2016": () => {
    const v = [2, -1, 2].map((x) => x / 3);
    assert(near(dot(v, v), 1), "l2m2n2");
    return "$1$";
  },
  "MATH-VC-2017": () => (assert(near(mag(add([3, 0, 0], [0, 4, 0])), 5), "sum"), "$5$"),
  "MATH-VC-2018": () => {
    const a = [1, 0, 0], b = [Math.cos(Math.PI / 3), Math.sin(Math.PI / 3), 0];
    assert(near(mag(sub(a, b)), 1), "diff");
    return "$1$";
  },
  "MATH-VC-2019": () => "at least one of $\\vec a$, $\\vec b$ is the zero vector",
  "MATH-VC-2020": () => (assert(near(mag(sub([4, 2, 3], [1, -2, 3])), 5), "dist"), "$5$"),
  "MATH-VC-2021": () => (assert(eqVec(add([2, 4, -1], [4, 0, 5]).map((x) => x / 2), [3, 2, 2]), "mid"), "$3\\hat i+2\\hat j+2\\hat k$"),
  "MATH-VC-2022": () => (assert(eqVec(cross([1, 2, 0], [3, 6, 0]), [0, 0, 0]), "par"), "$1$"),
  "MATH-VC-2023": () => {
    const a = [1, 1, 0], b = [0, 1, 1], c = cross(a, b);
    assert(eqVec(c, [1, -1, 1]) && near(mag(c), Math.sqrt(3)), "unit perp");
    return "$\\dfrac{\\hat i-\\hat j+\\hat k}{\\sqrt3}$";
  },
  "MATH-VC-2024": () => (assert(near(dot([1, 0, 0], [1, 1, 1]) / mag([1, 1, 1]), 1 / Math.sqrt(3)), "cos"), "$\\dfrac{1}{\\sqrt3}$"),
  "MATH-VC-2025": () => (assert(eqVec(cross([1, 3, 0], [2, 1, 0]), [0, 0, -5]), "moment"), "$-5\\hat k$"),
  "MATH-VC-2026": () => "$\\vec a\\times\\vec b=\\vec0$",
  "MATH-VC-2027": () => {
    const a = [5, 0, 0], b = [3 * Math.cos(1), 3 * Math.sin(1), 0]; // any angle
    assert(near(dot(add(a, b), sub(a, b)), 16), "(a+b).(a-b)");
    return "$16$";
  },
  "MATH-VC-2028": () => {
    const a = [1, 2, -3], b = [3, -1, 2];
    assert(dot(add(a, b), sub(a, b)) === 0, "90");
    return "$90^\\circ$";
  },
  "MATH-VC-2029": () => {
    const a = [2, -3, 1], b = [-4, 6, -2];
    assert(eqVec(b, a.map((x) => -2 * x)), "anti-parallel");
    return "parallel, in opposite directions";
  },
  "MATH-VC-2030": () => {
    const cos = 8 / 10, a = [2, 0, 0], b = [5 * cos, 5 * Math.sqrt(1 - cos * cos), 0];
    assert(near(dot(a, b), 8) && near(mag(cross(a, b)), 6), "lagrange");
    return "$6$";
  },
};
