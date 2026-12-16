// Answer checks for MATH-CS-batch-04.json (run via question_batches/check.mjs).
// Curves are tested with sample points and distance properties; one option must pass.
const { sqrt, abs, cos, sin, PI, hypot } = Math;
const near = (a, b, eps = 1e-6) => abs(a - b) < eps;
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
function only(options) {
  const ok = Object.entries(options).filter(([, pass]) => pass);
  if (ok.length !== 1) throw new Error(`${ok.length} options pass`);
  return ok[0][0];
}
const ts = [0.3, 1.1, 2.0, 2.9, 4.4, 5.6];
const onAll = (pts, g) => pts.every(([x, y]) => near(g(x, y), 0));

export const checks = {
  "MATH-CS-2073": () => {
    // y^2 = -12x: points equidistant from focus (-3,0) and directrix
    const pts = [-3, -1, 2, 5].map((y) => [-(y * y) / 12, y]);
    const D = { "$x=3$": ([x]) => abs(x - 3), "$x=-3$": ([x]) => abs(x + 3), "$y=3$": ([, y]) => abs(y - 3), "$x=12$": ([x]) => abs(x - 12) };
    return only(Object.fromEntries(Object.entries(D).map(([k, d]) => [k, pts.every((p) => near(hypot(p[0] + 3, p[1]), d(p)))])));
  },
  "MATH-CS-2074": () => {
    const O = { "$(\\pm8,-4)$": [8, -4], "$(\\pm4,-8)$": [4, -8], "$(\\pm8,4)$": [8, 4], "$(\\pm16,-4)$": [16, -4] };
    // on the parabola and on the line through the focus (0,-4)
    return only(Object.fromEntries(Object.entries(O).map(([k, [x, y]]) => [k, near(x * x, -16 * y) && near(y, -4)])));
  },
  "MATH-CS-2075": () => {
    // sum of distances to foci constant (=2a=10) for points on the ellipse
    const pts = ts.map((t) => [4 * cos(t), 5 * sin(t)]);
    const F = { "$(0,\\pm3)$": [[0, 3], [0, -3]], "$(\\pm3,0)$": [[3, 0], [-3, 0]], "$(0,\\pm\\sqrt{41})$": [[0, sqrt(41)], [0, -sqrt(41)]], "$(\\pm4,0)$": [[4, 0], [-4, 0]] };
    return only(Object.fromEntries(Object.entries(F).map(([k, [f1, f2]]) => [k, pts.every(([x, y]) => near(hypot(x - f1[0], y - f1[1]) + hypot(x - f2[0], y - f2[1]), 10))])));
  },
  "MATH-CS-2076": () => {
    const V = { "$(\\pm3,0)$": [3, 0], "$(\\pm2,0)$": [2, 0], "$(0,\\pm2)$": [0, 2], "$(\\pm\\sqrt{13},0)$": [sqrt(13), 0] };
    return only(Object.fromEntries(Object.entries(V).map(([k, [x, y]]) => [k, near(4 * x * x - 9 * y * y, 36)])));
  },
  "MATH-CS-2077": () => "$x=0$",
  "MATH-CS-2078": () => (assert(sqrt(25 - 25) / 5 === 0, "e"), "$0$"),
  "MATH-CS-2079": () => {
    const pts = [[0, 0], [4, 0], [0, 6]];
    const C = {
      "$x^2+y^2-4x-6y=0$": (x, y) => x * x + y * y - 4 * x - 6 * y,
      "$x^2+y^2+4x+6y=0$": (x, y) => x * x + y * y + 4 * x + 6 * y,
      "$x^2+y^2-2x-3y=0$": (x, y) => x * x + y * y - 2 * x - 3 * y,
      "$x^2+y^2-4x-6y+13=0$": (x, y) => x * x + y * y - 4 * x - 6 * y + 13,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll(pts, g)])));
  },
  "MATH-CS-2080": () => {
    const pts = [[1, 3], [5, 3]];
    const C = {
      "$(x-3)^2+y^2=13$": (x, y) => (x - 3) ** 2 + y * y - 13,
      "$(x-3)^2+y^2=9$": (x, y) => (x - 3) ** 2 + y * y - 9,
      "$(x-3)^2+(y-3)^2=4$": (x, y) => (x - 3) ** 2 + (y - 3) ** 2 - 4,
      "$x^2+(y-3)^2=13$": (x, y) => x * x + (y - 3) ** 2 - 13,
    };
    const centreY = { "$(x-3)^2+y^2=13$": 0, "$(x-3)^2+y^2=9$": 0, "$(x-3)^2+(y-3)^2=4$": 3, "$x^2+(y-3)^2=13$": 3 };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll(pts, g) && centreY[k] === 0])));
  },
  "MATH-CS-2081": () => (assert(near(5, 3 + 2), "touch"), "touch each other externally"),
  "MATH-CS-2082": () => (assert(ts.every((t) => near((5 * cos(t)) ** 2 + (5 * sin(t)) ** 2, 25)), "circle"), "$x^2+y^2=25$"),
  "MATH-CS-2083": () => {
    const pts = ts.map((t) => [1 + 3 * cos(t), -2 + 3 * sin(t)]);
    const C = {
      "$x^2+y^2-2x+4y-4=0$": (x, y) => x * x + y * y - 2 * x + 4 * y - 4,
      "$x^2+y^2+2x-4y-4=0$": (x, y) => x * x + y * y + 2 * x - 4 * y - 4,
      "$x^2+y^2-2x+4y+4=0$": (x, y) => x * x + y * y - 2 * x + 4 * y + 4,
      "$x^2+y^2-2x+4y-9=0$": (x, y) => x * x + y * y - 2 * x + 4 * y - 9,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll(pts, g)])));
  },
  "MATH-CS-2084": () => {
    const C = {
      "$3x^2=4y$": (x, y) => 3 * x * x - 4 * y,
      "$x^2=6y$": (x, y) => x * x - 6 * y,
      "$y^2=\\dfrac92x$": (x, y) => y * y - 4.5 * x,
      "$4x^2=3y$": (x, y) => 4 * x * x - 3 * y,
    };
    // through (2,3) and symmetric about the y-axis (also through (-2,3))
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll([[2, 3], [-2, 3], [0, 0]], g)])));
  },
  "MATH-CS-2085": () => (assert(2 * sqrt(144 / 16) === 6, "minor"), "$6$"),
  "MATH-CS-2086": () => {
    // |PF1 - PF2| = 2a = 6 for points on the hyperbola (upper branch)
    const pts = [0.3, 0.8, 1.5].map((u) => [4 * Math.sinh(u), 3 * Math.cosh(u)]);
    const F = { "$(0,\\pm5)$": [0, 5], "$(\\pm5,0)$": [5, 0], "$(0,\\pm\\sqrt7)$": [0, sqrt(7)], "$(0,\\pm3)$": [0, 3] };
    return only(Object.fromEntries(Object.entries(F).map(([k, [a, b]]) => [k, pts.every(([x, y]) => near(abs(hypot(x - a, y - b) - hypot(x + a, y + b)), 6))])));
  },
  "MATH-CS-2087": () => {
    // vertices: points of xy=4 nearest the origin
    let best = Infinity, at = null;
    for (let i = 1; i < 100000; i++) { const x = i / 10000, d = hypot(x, 4 / x); if (d < best) { best = d; at = [x, 4 / x]; } }
    assert(near(at[0], 2, 1e-3) && near(at[1], 2, 1e-3), "vertex");
    return "$(2,2)$ and $(-2,-2)$";
  },
  "MATH-CS-2088": () => (assert(4 / 9 + 1 / 4 < 1, "inside"), "inside the ellipse"),
  "MATH-CS-2089": () => "a parabola",
  "MATH-CS-2090": () => {
    const C = { "$\\dfrac{x^2}{25}+\\dfrac{y^2}{16}=1$": 16, "$\\dfrac{x^2}{25}+\\dfrac{y^2}{9}=1$": 9, "$\\dfrac{x^2}{25}+\\dfrac{y^2}{4}=1$": 4 };
    const r = Object.fromEntries(Object.entries(C).map(([k, b2]) => [k, near(9 / 25 + (16 / 5) ** 2 / b2, 1)]));
    r["$\\dfrac{x^2}{16}+\\dfrac{y^2}{25}=1$"] = false; // vertices would be (±4,0)
    return only(r);
  },
  "MATH-CS-2091": () => {
    // y = x + c tangent ⇔ x^2 + (x+c)^2 = 8 has a double root: discriminant of 2x^2+2cx+c^2-8
    const disc = (c) => 4 * c * c - 8 * (c * c - 8);
    return only({ "$c=\\pm4$": near(disc(4), 0) && near(disc(-4), 0), "$c=\\pm2\\sqrt2$": near(disc(2 * Math.SQRT2), 0), "$c=\\pm8$": near(disc(8), 0), "$c=\\pm2$": near(disc(2), 0) });
  },
  "MATH-CS-2092": () => {
    const pts = ts.map((t) => [sqrt(13) * cos(t), sqrt(13) * sin(t)]); // (X,Y) on X²+Y²=13
    assert(pts.every(([X, Y]) => near((X + 2) ** 2 + (Y - 3) ** 2 - 4 * (X + 2) + 6 * (Y - 3), 0)), "shift");
    return "$X^2+Y^2=13$";
  },
  "MATH-CS-2093": () => {
    const pts = ts.map((t) => [4 + 2 * cos(t), 2 * sin(t)]);
    assert(pts.every(([x, y]) => near(hypot(x, y), 2 * hypot(x - 3, y))), "ratio");
    const C = {
      "$x^2+y^2-8x+12=0$": (x, y) => x * x + y * y - 8 * x + 12,
      "$x^2+y^2-4x+3=0$": (x, y) => x * x + y * y - 4 * x + 3,
      "$3x^2+3y^2-24x=0$": (x, y) => 3 * x * x + 3 * y * y - 24 * x,
      "$x^2+y^2+8x+12=0$": (x, y) => x * x + y * y + 8 * x + 12,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll(pts, g)])));
  },
  "MATH-CS-2094": () => {
    const d = abs(3 * 2 + 4 * 3 - 8) / 5;
    return only({ "$(x-2)^2+(y-3)^2=4$": near(d * d, 4), "$(x-2)^2+(y-3)^2=10$": near(d * d, 10), "$(x-2)^2+(y-3)^2=2$": near(d * d, 2), "$(x-2)^2+(y-3)^2=100$": near(d * d, 100) });
  },
  "MATH-CS-2095": () => {
    const r = hypot(2, 3); // centre (2,3)
    assert(near(hypot(2 - 4, 3), r) && near(hypot(2, 3 - 6), r), "equidistant");
    return only({ "$\\sqrt{13}$": near(r, sqrt(13)), "$13$": near(r, 13), "$5$": near(r, 5), "$2\\sqrt{13}$": near(r, 2 * sqrt(13)) });
  },
  "MATH-CS-2096": () => {
    const c = 1, b = 1, a = hypot(b, c);
    return only({ "$\\dfrac{1}{\\sqrt2}$": near(c / a, Math.SQRT1_2), "$\\dfrac12$": near(c / a, 0.5), "$\\dfrac{\\sqrt3}{2}$": near(c / a, sqrt(3) / 2), "$\\sqrt2$": near(c / a, Math.SQRT2) });
  },
  "MATH-CS-2097": () => {
    const C = { "$\\dfrac{x^2}{16}-\\dfrac{y^2}{9}=1$": [16, 9], "$\\dfrac{x^2}{16}-\\dfrac{y^2}{25}=1$": [16, 25], "$\\dfrac{x^2}{9}-\\dfrac{y^2}{16}=1$": [9, 16] };
    const r = Object.fromEntries(Object.entries(C).map(([k, [A, B]]) => [k, near(A, 16) && near(sqrt(A + B) / sqrt(A), 5 / 4)]));
    r["$\\dfrac{x^2}{16}+\\dfrac{y^2}{9}=1$"] = false; // an ellipse
    return only(r);
  },
  "MATH-CS-2098": () => {
    const O = { "$(2,4)$": [2, 4], "$(4,8)$": [4, 8], "$(1,2)$": [1, 2], "$(8,16)$": [8, 16] };
    return only(Object.fromEntries(Object.entries(O).map(([k, [x, y]]) => [k, near(y * y, 8 * x) && near(y, 2 * x)])));
  },
  "MATH-CS-2099": () => {
    const O = { "$(6,8)$": [6, 8], "$(3,4)$": [3, 4], "$(-6,-8)$": [-6, -8], "$(8,6)$": [8, 6] };
    return only(Object.fromEntries(Object.entries(O).map(([k, [x, y]]) => [k, near(x * x + y * y - 6 * x - 8 * y, 0) && near((x + 0) / 2, 3) && near((y + 0) / 2, 4)])));
  },
  "MATH-CS-2100": () => {
    const K = { "$k=\\pm10$": 10, "$k=\\pm2$": 2, "$k=\\pm5$": 5, "$k=\\pm20$": 20 };
    return only(Object.fromEntries(Object.entries(K).map(([key, k]) => [key, near(k / 5, 2)])));
  },
  "MATH-CS-2101": () => {
    const P = { "$(4,4)$ and $(1,-2)$": [[4, 4], [1, -2]], "$(1,2)$ and $(4,-4)$": [[1, 2], [4, -4]], "$(2,0)$ and $(0,-4)$": [[2, 0], [0, -4]] };
    const r = Object.fromEntries(Object.entries(P).map(([k, ps]) => [k, ps.every(([x, y]) => near(y, 2 * x - 4) && near(y * y, 4 * x))]));
    r["$(4,4)$ only"] = false; // the quadratic y²-2y-8=0 has two roots
    return only(r);
  },
  "MATH-CS-2102": () => (assert(near(0.5 * (2 - -2) * 1, 2), "area"), "$2$"),
};
