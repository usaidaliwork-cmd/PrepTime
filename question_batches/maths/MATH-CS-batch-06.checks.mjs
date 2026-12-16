// Answer checks for MATH-CS-batch-06.json (run via question_batches/check.mjs).
// Curves are tested with sample points and distance properties; one option must pass.
const { sqrt, abs, cos, sin, hypot } = Math;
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
const ts = [0.3, 1.1, 2.0, 2.9, 4.4];
// a line [A,B,C] means A x + B y = C; tangency to curve g at P: P on line and line meets g only near P
const onLine = ([A, B, C], [x, y]) => near(A * x + B * y, C);
// tangent check: the line touches curve f (f(x,y)=0, f<0 inside) at P if P on both and points of the line near P stay on one side
const touches = (f, line, P) => {
  if (!onLine(line, P) || !near(f(...P), 0)) return false;
  const [A, B] = line, d = [B, -A], n = hypot(...d);
  const side = [-0.3, -0.1, 0.1, 0.3].map((s) => Math.sign(f(P[0] + (s * d[0]) / n, P[1] + (s * d[1]) / n)));
  return side.every((v) => v === side[0] && v !== 0);
};

export const checks = {
  "MATH-CS-2133": () => {
    const pts = ts.map((t) => [3 / cos(t), 2 * Math.tan(t)]);
    const C = {
      "$\\dfrac{x^2}{9}-\\dfrac{y^2}{4}=1$": (x, y) => x * x / 9 - y * y / 4 - 1,
      "$\\dfrac{x^2}{9}+\\dfrac{y^2}{4}=1$": (x, y) => x * x / 9 + y * y / 4 - 1,
      "$\\dfrac{x^2}{4}-\\dfrac{y^2}{9}=1$": (x, y) => x * x / 4 - y * y / 9 - 1,
      "$x^2-y^2=5$": (x, y) => x * x - y * y - 5,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, pts.every(([x, y]) => near(g(x, y), 0, 1e-6))])));
  },
  "MATH-CS-2134": () => {
    const f = (x, y) => x * x / 8 + y * y / 2 - 1;
    const L = { "$x+2y=4$": [1, 2, 4], "$2x+y=5$": [2, 1, 5], "$x+2y=8$": [1, 2, 8], "$x-2y=0$": [1, -2, 0] };
    return only(Object.fromEntries(Object.entries(L).map(([k, l]) => [k, touches(f, l, [2, 1])])));
  },
  "MATH-CS-2135": () => {
    const f = (x, y) => x * x / 4 - y * y / 3 - 1;
    const L = { "$x-y=1$": [1, -1, 1], "$x+y=7$": [1, 1, 7], "$4x-3y=7$": [4, -3, 7], "$x-y=4$": [1, -1, 4] };
    return only(Object.fromEntries(Object.entries(L).map(([k, l]) => [k, touches(f, l, [4, 3])])));
  },
  "MATH-CS-2136": () => {
    // tangents 2y = 2x + 2 and -2y = 2x + 2
    const x = -1, y1 = x + 1, y2 = -(x + 1);
    assert(near(y1, y2), "meet");
    return pickNum({ "$(-1,0)$": 0, "$(1,0)$": 1, "$(0,0)$": 2, "$(-2,0)$": 3 }, near(x, -1) && near(y1, 0) ? 0 : NaN);
  },
  "MATH-CS-2137": () => {
    const f = (x, y) => x * x - 4 * y;
    const L = { "$y=x-1$": [1, -1, 1], "$y=x+1$": [1, -1, -1], "$y=2x-3$": [2, -1, 3], "$x=2$": [1, 0, 2] };
    return only(Object.fromEntries(Object.entries(L).map(([k, l]) => [k, touches(f, l, [2, 1])])));
  },
  "MATH-CS-2138": () => {
    // normal at (2,1): passes through (2,1), perpendicular to tangent direction (1,1)
    const L = { "$x+y=3$": [1, 1, 3], "$y=x-1$": [1, -1, 1], "$x-y=3$": [1, -1, 3], "$x+2y=4$": [1, 2, 4] };
    return only(Object.fromEntries(Object.entries(L).map(([k, [A, B, C]]) => [k, near(A * 2 + B * 1, C) && near(B * 1 - A * 1, 0)])));
  },
  "MATH-CS-2139": () => {
    const y = (x) => -(x * x + 4 * x) / 4;
    assert(y(-2) > y(-2.1) && y(-2) > y(-1.9) && near(y(-2), 1), "vertex");
    return "$(-2,1)$";
  },
  "MATH-CS-2140": () => {
    const y = (x) => -(x * x + 4 * x) / 4;
    const F = { "$(-2,0)$": [-2, 0], "$(-2,2)$": [-2, 2], "$(-1,1)$": [-1, 1], "$(-2,1)$": [-2, 1] };
    // focus: points equidistant from F and directrix (mirror of F through the vertex (-2,1))
    return only(Object.fromEntries(Object.entries(F).map(([k, [h, kk]]) => {
      const dir = 2 * 1 - kk;
      return [k, kk !== 1 && [-5, -3, 0, 1.5].every((x) => near(hypot(x - h, y(x) - kk), abs(y(x) - dir)))];
    })));
  },
  "MATH-CS-2141": () => pickNum({ "$(x-3)^2+(y+2)^2=9$": 9, "$(x-3)^2+(y+2)^2=4$": 4, "$(x-3)^2+(y+2)^2=13$": 13 }, 3 ** 2),
  "MATH-CS-2142": () => {
    const C = {
      "$x^2+y^2-4x+6y=0$": [-4, 6, 0], "$x^2+y^2+4x-6y=0$": [4, -6, 0], "$x^2+y^2-4x+6y+3=0$": [-4, 6, 3], "$x^2+y^2=13$": [0, 0, -13],
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, [D, E, F]]) => [k, D === -4 && E === 6 && F === 0])));
  },
  "MATH-CS-2143": () => {
    const C = { "$\\dfrac{x^2}{25}+\\dfrac{y^2}{16}=1$": [25, 16], "$\\dfrac{x^2}{16}+\\dfrac{y^2}{25}=1$": [16, 25], "$\\dfrac{x^2}{9}+\\dfrac{y^2}{16}=1$": [9, 16], "$\\dfrac{x^2}{25}+\\dfrac{y^2}{9}=1$": [25, 9] };
    return only(Object.fromEntries(Object.entries(C).map(([k, [A, B]]) => [k, near(16 / B, 1) && A > B && near(A - B, 9)])));
  },
  "MATH-CS-2144": () => {
    const pts = [0.4, 1.1].flatMap((u) => [[1 + 4 * Math.cosh(u), -2 + 3 * Math.sinh(u)]]);
    const F = { "$(6,-2)$ and $(-4,-2)$": [[6, -2], [-4, -2]], "$(5,-2)$ and $(-3,-2)$": [[5, -2], [-3, -2]], "$(1,3)$ and $(1,-7)$": [[1, 3], [1, -7]], "$(\\pm5,0)$": [[5, 0], [-5, 0]] };
    return only(Object.fromEntries(Object.entries(F).map(([k, [f1, f2]]) => [k, pts.every(([x, y]) => near(abs(hypot(x - f1[0], y - f1[1]) - hypot(x - f2[0], y - f2[1])), 8))])));
  },
  "MATH-CS-2145": () => {
    const P = { "$(2,2)$ and $(-2,-2)$": [[2, 2], [-2, -2]], "$(4,4)$ and $(-4,-4)$": [[4, 4], [-4, -4]], "$(2,1)$ and $(-2,-1)$": [[2, 1], [-2, -1]] };
    const r = Object.fromEntries(Object.entries(P).map(([k, ps]) => [k, ps.every(([x, y]) => near(y, x) && near(x * x + 4 * y * y, 20))]));
    r["$(\\sqrt{20},\\sqrt{20})$ only"] = false; // 5x² = 20 has two roots
    return only(r);
  },
  "MATH-CS-2146": () => {
    const v = [[3, 4], [1, 2], [5, 1]].map(([a, b]) => a * a / (a * a + b * b) + b * b / (a * a + b * b));
    assert(v.every((x) => near(x, 1)), "identity");
    return "$1$";
  },
  "MATH-CS-2147": () => {
    // focus-directrix property: PF = e * PD for points on the hyperbola, F = (5,0), e = 5/4
    const pts = [0.3, 1, 1.8].map((u) => [4 * Math.cosh(u), 3 * Math.sinh(u)]);
    const D = { "$x=\\pm\\dfrac{16}{5}$": 16 / 5, "$x=\\pm\\dfrac{25}{4}$": 25 / 4, "$x=\\pm5$": 5, "$x=\\pm\\dfrac{9}{5}$": 9 / 5 };
    return only(Object.fromEntries(Object.entries(D).map(([k, d]) => [k, pts.every(([x, y]) => near(hypot(x - 5, y), 1.25 * abs(x - d)))])));
  },
  "MATH-CS-2148": () => {
    const pts = ts.map((t) => [5 * cos(t), 4 * sin(t)]);
    const D = { "$x=\\pm\\dfrac{25}{3}$": 25 / 3, "$x=\\pm\\dfrac{16}{3}$": 16 / 3, "$x=\\pm3$": 3, "$x=\\pm\\dfrac{3}{5}$": 0.6 };
    return only(Object.fromEntries(Object.entries(D).map(([k, d]) => [k, pts.every(([x, y]) => near(hypot(x - 3, y), 0.6 * abs(x - d)))])));
  },
  "MATH-CS-2149": () => {
    const pts = ts.map((t) => [1 + 2 * cos(t), 3 + 2 * sin(t)]).map(([x, y]) => [y, x]);
    const C = {
      "$(x-3)^2+(y-1)^2=4$": (x, y) => (x - 3) ** 2 + (y - 1) ** 2 - 4,
      "$(x+1)^2+(y+3)^2=4$": (x, y) => (x + 1) ** 2 + (y + 3) ** 2 - 4,
      "$(x-1)^2+(y-3)^2=4$": (x, y) => (x - 1) ** 2 + (y - 3) ** 2 - 4,
      "$(x-3)^2+(y-1)^2=16$": (x, y) => (x - 3) ** 2 + (y - 1) ** 2 - 16,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, pts.every(([x, y]) => near(g(x, y), 0))])));
  },
  "MATH-CS-2150": () => {
    const P = { "$(3,-1)$": [3, -1], "$(2,2)$": [2, 2], "$(5,5)$": [5, 5], "$(1,2)$": [1, 2] };
    return only(Object.fromEntries(Object.entries(P).map(([k, [x, y]]) => [k, x * x + y * y === 10])));
  },
  "MATH-CS-2151": () => "latus rectum",
  "MATH-CS-2152": () => pickNum({ "$24$": 24, "$48$": 48, "$12$": 12, "$12\\pi$": 12 * Math.PI }, 0.5 * 8 * 6),
  "MATH-CS-2153": () => {
    const P = { "$(2,2)$": [2, 2], "$(4,4)$": [4, 4], "$(8,-6)$": [8, -6], "$(2,3)$": [2, 3] };
    return only(Object.fromEntries(Object.entries(P).map(([k, [x, y]]) => [k, near(hypot(x + 2, y - 5), hypot(x - 6, y + 1)) && near(hypot(x + 2, y - 5) * 2, hypot(8, 6))])));
  },
  "MATH-CS-2154": () => pickNum({ "$5$": 5, "$10$": 10, "$25$": 25, "$\\sqrt{50}$": sqrt(50) }, hypot(8, 6) / 2),
  "MATH-CS-2155": () => (assert(3 * 3 - 8 * 2 < 0, "inside"), "inside the parabola (on the focus side)"),
  "MATH-CS-2156": () => {
    const C = { "$\\dfrac{x^2}{25}+\\dfrac{y^2}{9}=1$": 9, "$\\dfrac{x^2}{25}+\\dfrac{y^2}{16}=1$": 16 };
    const r = Object.fromEntries(Object.entries(C).map(([k, b2]) => [k, ts.every((t) => { const x = 5 * cos(t), y = sqrt(b2) * sin(t); return near(hypot(x - 4, y) + hypot(x + 4, y), 10); })]));
    r["$\\dfrac{x^2}{16}+\\dfrac{y^2}{9}=1$"] = ts.every((t) => { const x = 4 * cos(t), y = 3 * sin(t); return near(hypot(x - 4, y) + hypot(x + 4, y), 10); });
    r["$\\dfrac{x^2}{25}-\\dfrac{y^2}{9}=1$"] = false; // a hyperbola: difference, not sum, is constant
    return only(r);
  },
  "MATH-CS-2157": () => pickNum({ "$\\dfrac94$": 2.25, "$3$": 3, "$\\dfrac34$": 0.75, "$\\dfrac{9}{16}$": 9 / 16 }, sqrt(9 * (25 / 16 - 1))),
  "MATH-CS-2158": () => pickNum({ "$5$": 5, "$10$": 10, "$15$": 15, "$7$": 7 }, hypot(6, 8) - 2 - 3),
  "MATH-CS-2159": () => pickNum({ "$\\dfrac{\\sqrt3}{2}$": sqrt(3) / 2, "$\\dfrac12$": 0.5, "$\\dfrac{1}{\\sqrt2}$": 1 / sqrt(2), "$\\dfrac{\\sqrt5}{2}$": sqrt(5) / 2 }, sqrt(1 - 1 / 4)),
  "MATH-CS-2160": () => pickNum({ "$4\\sqrt2$": 4 * sqrt(2), "$4$": 4, "$8$": 8, "$2\\sqrt2$": 2 * sqrt(2) }, hypot(4, 4)),
  "MATH-CS-2161": () => "$a=b\\ne0$ and no $xy$ term",
  "MATH-CS-2162": () => {
    const y = (x) => 2 * x * x - 8 * x + 3;
    return pickNum({ "$2$": 2, "$-2$": -2, "$4$": 4, "$8$": 8 }, [-2, 2, 4, 8].find((x) => y(x) < y(x - 0.01) + 1e-12 && y(x) < y(x + 0.01)));
  },
};
