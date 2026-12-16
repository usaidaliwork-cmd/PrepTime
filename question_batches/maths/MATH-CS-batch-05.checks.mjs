// Answer checks for MATH-CS-batch-05.json (run via question_batches/check.mjs).
// Curves are tested with sample points and distance properties; one option must pass.
const { sqrt, abs, cos, sin, hypot, cosh, sinh } = Math;
const near = (a, b, eps = 1e-6) => abs(a - b) < eps;
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
function only(options) {
  const ok = Object.entries(options).filter(([, pass]) => pass);
  if (ok.length !== 1) throw new Error(`${ok.length} options pass`);
  return ok[0][0];
}
const pickNum = (cands, v) => only(Object.fromEntries(Object.entries(cands).map(([k, x]) => [k, near(x, v)])));
const ts = [0.3, 1.1, 2.0, 2.9, 4.4, 5.6];
const onAll = (pts, g) => pts.every(([x, y]) => near(g(x, y), 0));

export const checks = {
  "MATH-CS-2103": () => {
    const f = (x) => x * x - 6 * x + 5;
    // vertex: minimum point
    assert(f(3) < f(2.9) && f(3) < f(3.1), "min");
    return pickNum({ "$(3,-4)$": 1, "$(-3,-4)$": 0, "$(3,4)$": 0, "$(6,5)$": 0 }, f(3) === -4 ? 1 : NaN);
  },
  "MATH-CS-2104": () => {
    // focus F: every point (x, f(x)) equidistant from F and directrix y = 3 - 1/4
    const f = (x) => x * x - 4 * x + 7;
    const F = { "$\\left(2,\\dfrac{13}{4}\\right)$": [2, 13 / 4], "$(2,3)$": [2, 3], "$\\left(2,\\dfrac{11}{4}\\right)$": [2, 11 / 4], "$(2,4)$": [2, 4] };
    return only(Object.fromEntries(Object.entries(F).map(([k, [h, kk]]) => {
      const dir = 2 * 3 - kk; // directrix mirror of focus about the vertex
      return [k, [-1, 0.5, 2, 3.7].every((x) => near(hypot(x - h, f(x) - kk), abs(f(x) - dir)))];
    })));
  },
  "MATH-CS-2105": () => {
    const g = (x, y) => x * x + 4 * y * y - 2 * x + 16 * y + 13;
    const pts = ts.map((t) => [1 + 2 * cos(t), -2 + sin(t)]);
    assert(onAll(pts, g), "centre (1,-2)");
    return "$(1,-2)$";
  },
  "MATH-CS-2106": () => {
    const g = (x, y) => x * x + 4 * y * y - 2 * x + 16 * y + 13;
    assert(near(g(3, -2), 0) && near(g(-1, -2), 0) && near(g(1, -1), 0), "axes");
    return pickNum({ "$4$": 4, "$2$": 2, "$8$": 8, "$1$": 1 }, hypot(3 - -1, 0));
  },
  "MATH-CS-2107": () => {
    const g = (x, y) => 9 * x * x - 4 * y * y + 18 * x + 16 * y - 43;
    const pts = [0.3, 1, 1.7].flatMap((u) => [[-1 + 2 * cosh(u), 2 + 3 * sinh(u)], [-1 - 2 * cosh(u), 2 - 3 * sinh(u)]]);
    assert(onAll(pts, g), "centre (-1,2)");
    return "$(-1,2)$";
  },
  "MATH-CS-2108": () => pickNum({ "$\\dfrac53$": 5 / 3, "$\\dfrac54$": 5 / 4, "$\\dfrac43$": 4 / 3, "$\\dfrac{\\sqrt7}{3}$": sqrt(7) / 3 }, sqrt(1 + (4 / 3) ** 2)),
  "MATH-CS-2109": () => pickNum({ "$\\sqrt2$": sqrt(2), "$2$": 2, "$1$": 1, "$\\dfrac{1}{\\sqrt2}$": 1 / sqrt(2) }, sqrt(1 + 1)),
  "MATH-CS-2110": () => {
    const c = 4;
    const s = ts.map((t) => [6 * cos(t), sqrt(20) * sin(t)]).map(([x, y]) => hypot(x - c, y) + hypot(x + c, y));
    assert(s.every((v) => near(v, s[0])), "constant");
    return pickNum({ "$12$": 12, "$6$": 6, "$8$": 8, "$2\\sqrt{20}$": 2 * sqrt(20) }, s[0]);
  },
  "MATH-CS-2111": () => {
    const d = [0.4, 1.2].map((u) => [4 * cosh(u), 3 * sinh(u)]).map(([x, y]) => abs(hypot(x - 5, y) - hypot(x + 5, y)));
    assert(near(d[0], d[1]), "constant");
    return pickNum({ "$8$": 8, "$10$": 10, "$6$": 6, "$4$": 4 }, d[0]);
  },
  "MATH-CS-2112": () => {
    // centre (1,2), r = 3; tangent length = sqrt(d^2 - r^2)
    return pickNum({ "$4$": 4, "$16$": 16, "$\\sqrt{46}$": sqrt(46), "$5$": 5 }, sqrt(hypot(5 - 1, 5 - 2) ** 2 - 9));
  },
  "MATH-CS-2113": () => {
    // points with equal power to both circles lie on the radical axis
    const s1 = (x, y) => x * x + y * y - 4 * x - 6, s2 = (x, y) => x * x + y * y + 2 * y - 8;
    const L = { "$2x+y-1=0$": (x) => 1 - 2 * x, "$4x+2y+2=0$": (x) => -1 - 2 * x, "$2x-y+1=0$": (x) => 2 * x + 1, "$x+2y-1=0$": (x) => (1 - x) / 2 };
    return only(Object.fromEntries(Object.entries(L).map(([k, y]) => [k, [-2, 0, 3].every((x) => near(s1(x, y(x)), s2(x, y(x))))])));
  },
  "MATH-CS-2114": () => {
    const pts = [[3, 0], [0, 3], [1, 1]];
    const C = {
      "$x^2+y^2-7x-7y+12=0$": (x, y) => x * x + y * y - 7 * x - 7 * y + 12,
      "$x^2+y^2+7x+7y-30=0$": (x, y) => x * x + y * y + 7 * x + 7 * y - 30,
      "$x^2+y^2-3x-3y=0$": (x, y) => x * x + y * y - 3 * x - 3 * y,
      "$x^2+y^2-9=0$": (x, y) => x * x + y * y - 9,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll(pts, g)])));
  },
  "MATH-CS-2115": () => {
    const O = { "$\\left(\\dfrac12,-2\\right)$": [0.5, -2], "$(8,-8)$": [8, -8], "$(2,-4)$": [2, -4], "$\\left(\\dfrac12,2\\right)$": [0.5, 2] };
    // on the parabola and collinear with (8,8) and the focus (2,0)
    return only(Object.fromEntries(Object.entries(O).map(([k, [x, y]]) => [k, near(y * y, 8 * x) && near((8 - 2) * (y - 0) - (8 - 0) * (x - 2), 0)])));
  },
  "MATH-CS-2116": () => pickNum({ "$13$": 13, "$15$": 15, "$9$": 9, "$5$": 5 }, hypot(9 - 4, 12)),
  "MATH-CS-2117": () => {
    // chord x = c = 4: y = ±b^2/a
    const y = 3 * sqrt(1 - 16 / 25);
    return pickNum({ "$\\dfrac{18}{5}$": 3.6, "$\\dfrac{50}{3}$": 50 / 3, "$\\dfrac95$": 1.8, "$6$": 6 }, 2 * y);
  },
  "MATH-CS-2118": () => {
    // y=2x+c into 16x^2 - 9y^2 = 144: discriminant zero
    const disc = (c) => { const A = 16 - 36, B = -36 * c, C = -9 * c * c - 144; return B * B - 4 * A * C; };
    return only({ "$2\\sqrt5$": near(disc(2 * sqrt(5)), 0, 1e-6), "$\\sqrt{52}$": near(disc(sqrt(52)), 0, 1e-6), "$5$": near(disc(5), 0, 1e-6), "$\\sqrt{20}+1$": near(disc(sqrt(20) + 1), 0, 1e-6) });
  },
  "MATH-CS-2119": () => pickNum({ "$5\\sqrt2$": 5 * sqrt(2), "$5$": 5, "$10$": 10, "$7\\sqrt2$": 7 * sqrt(2) }, hypot(1, 7)),
  "MATH-CS-2120": () => {
    const a = [-8, -4], b = [2, -4];
    const ang = (Math.acos((a[0] * b[0] + a[1] * b[1]) / (hypot(...a) * hypot(...b))) * 180) / Math.PI;
    return pickNum({ "$90^\\circ$": 90, "$60^\\circ$": 60, "$45^\\circ$": 45, "$180^\\circ$": 180 }, ang);
  },
  "MATH-CS-2121": () => pickNum({ "$\\dfrac35$": 0.6, "$\\dfrac45$": 0.8, "$\\dfrac53$": 5 / 3, "$\\dfrac34$": 0.75 }, sqrt(25 - 16) / 5),
  "MATH-CS-2122": () => pickNum({ "$\\dfrac54$": 1.25, "$\\dfrac53$": 5 / 3, "$\\dfrac45$": 0.8, "$\\dfrac{\\sqrt7}{4}$": sqrt(7) / 4 }, sqrt(16 + 9) / 4),
  "MATH-CS-2123": () => {
    const C = {
      "$(x-2)^2+(y+1)^2=25$": (x, y) => (x - 2) ** 2 + (y + 1) ** 2 - 25,
      "$(x+2)^2+(y-1)^2=25$": (x, y) => (x + 2) ** 2 + (y - 1) ** 2 - 25,
      "$(x-2)^2+(y+1)^2=5$": (x, y) => (x - 2) ** 2 + (y + 1) ** 2 - 5,
      "$(x-5)^2+(y-3)^2=25$": (x, y) => (x - 5) ** 2 + (y - 3) ** 2 - 25,
    };
    const centre = { "$(x-2)^2+(y+1)^2=25$": [2, -1], "$(x+2)^2+(y-1)^2=25$": [-2, 1], "$(x-2)^2+(y+1)^2=5$": [2, -1], "$(x-5)^2+(y-3)^2=25$": [5, 3] };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, near(g(5, 3), 0) && centre[k][0] === 2 && centre[k][1] === -1])));
  },
  "MATH-CS-2124": () => {
    // points on (y-2)^2 = 8(x+1) equidistant from focus (1,2) and the directrix
    const pts = [-2, 0, 3, 7].map((y) => [(y - 2) ** 2 / 8 - 1, y]);
    const D = { "$x=-3$": ([x]) => abs(x + 3), "$x=1$": ([x]) => abs(x - 1), "$x=-1$": ([x]) => abs(x + 1), "$y=-3$": ([, y]) => abs(y + 3) };
    return only(Object.fromEntries(Object.entries(D).map(([k, d]) => [k, pts.every((p) => near(hypot(p[0] - 1, p[1] - 2), d(p)))])));
  },
  "MATH-CS-2125": () => (assert(10 / sqrt(2) > 5, "misses"), "it does not meet it"),
  "MATH-CS-2126": () => pickNum({ "$8$": 8, "$4$": 4, "$10$": 10, "$6$": 6 }, 2 * sqrt(225 / 9 - 225 / 25)),
  "MATH-CS-2127": () => {
    const g = (x, y) => x * x + y * y + 2 * x - 4 * y + 5;
    assert(near(g(-1, 2), 0) && g(-1.01, 2) > 0 && g(-1, 2.01) > 0, "point");
    return "a single point";
  },
  "MATH-CS-2128": () => "a hyperbola",
  "MATH-CS-2129": () => {
    const g = (x, y) => x * x + y * y + 6 * x - 8 * y;
    const r = sqrt(9 + 16);
    assert(ts.every((t) => near(g(-3 + r * cos(t), 4 + r * sin(t)), 0)), "radius");
    return pickNum({ "$5$": 5, "$25$": 25, "$\\sqrt{7}$": sqrt(7), "$10$": 10 }, r);
  },
  "MATH-CS-2130": () => {
    // (2x+c)^2 = 8x has a double root: discriminant of 4x^2 + (4c-8)x + c^2
    const disc = (c) => (4 * c - 8) ** 2 - 16 * c * c;
    return only({ "$y=2x+1$": near(disc(1), 0), "$y=2x+2$": near(disc(2), 0), "$y=2x+4$": near(disc(4), 0), "$y=2x-1$": near(disc(-1), 0) });
  },
  "MATH-CS-2131": () => {
    const P = { "$(\\pm4,0)$": [4, 0], "$(0,\\pm3)$": [0, 3], "$(\\pm2\\sqrt2,\\pm\\tfrac{3}{\\sqrt2})$": [2 * sqrt(2), 3 / sqrt(2)], "$(\\pm3,0)$": [3, 0] };
    return only(Object.fromEntries(Object.entries(P).map(([k, [x, y]]) => [k, near(x * x / 16 + y * y / 9, 1) && near(hypot(x, y), 4)])));
  },
  "MATH-CS-2132": () => {
    const C = { "$x^2=8y$": (x) => (x * x) / 8, "$x^2=4y$": (x) => (x * x) / 4 };
    const r = Object.fromEntries(Object.entries(C).map(([k, y]) => [k, [-3, 1, 4].every((x) => near(hypot(x, y(x) - 2), abs(y(x) + 2)))]));
    r["$y^2=8x$"] = [1, 2].every((x) => near(hypot(x, sqrt(8 * x) - 2), abs(sqrt(8 * x) + 2)));
    r["$x^2+y^2=4$"] = near(hypot(2, 0 - 2), abs(0 + 2));
    return only(r);
  },
};
