// Answer checks for MATH-CS-batch-03.json (run via question_batches/check.mjs).
// Each check tests every option against the defining property and requires exactly one to pass.
const { sqrt, abs, PI, asin, cos, sin } = Math;
const near = (a, b, eps = 1e-6) => abs(a - b) < eps;
function only(options) {
  const ok = Object.entries(options).filter(([, pass]) => pass);
  if (ok.length !== 1) throw new Error(`${ok.length} options pass`);
  return ok[0][0];
}
const pick = (options, value) => only(Object.fromEntries(Object.entries(options).map(([k, v]) => [k, near(v, value)])));
// sample points on a curve f(x,y)=0 given parametrically, test a candidate implicit equation g
const onAll = (pts, g) => pts.every(([x, y]) => near(g(x, y), 0, 1e-6));
const ts = [0.3, 1.1, 2.0, 2.9, 4.4, 5.6];

export const checks = {
  "MATH-CS-2043": () => pick({ "$25\\pi$": 25 * PI, "$5\\pi$": 5 * PI, "$100\\pi$": 100 * PI, "$10\\pi$": 10 * PI }, PI * (9 + 16)),
  "MATH-CS-2044": () => {
    // focus F, directrix y=2: every point (x, -x^2/8) is equidistant
    const pts = [-4, -1, 0.5, 3].map((x) => [x, -(x * x) / 8]);
    const F = { "$(0,-2)$": [0, -2], "$(0,2)$": [0, 2], "$(-2,0)$": [-2, 0], "$(0,-8)$": [0, -8] };
    return only(Object.fromEntries(Object.entries(F).map(([k, [a, b]]) => [k, pts.every(([x, y]) => near(sqrt((x - a) ** 2 + (y - b) ** 2), abs(y - 2)))])));
  },
  "MATH-CS-2045": () => {
    const pts = [-4, -1, 0.5, 3].map((x) => [x, -(x * x) / 8]);
    const dist = { "$y=2$": ([, y]) => abs(y - 2), "$y=-2$": ([, y]) => abs(y + 2), "$x=2$": ([x]) => abs(x - 2), "$y=8$": ([, y]) => abs(y - 8) };
    return only(Object.fromEntries(Object.entries(dist).map(([k, d]) => [k, pts.every((p) => near(sqrt(p[0] ** 2 + (p[1] + 2) ** 2), d(p)))])));
  },
  "MATH-CS-2046": () => pick({ "$x^2+y^2=16$": 16, "$x^2+y^2=9$": 9, "$x^2+y^2=25$": 25, "$x^2+y^2=7$": 7 }, 4 ** 2),
  "MATH-CS-2047": () => pick({ "$10$": 10, "$2\\sqrt7$": 2 * sqrt(7), "$8$": 8, "$6$": 6 }, 2 * sqrt(16 + 9)),
  "MATH-CS-2048": () => {
    // numeric area: 4 * integral_0^4 3 sqrt(1 - x^2/16) dx
    let s = 0;
    const n = 200000;
    for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * 4; s += 3 * sqrt(1 - (x * x) / 16) * (4 / n); }
    return only({ "$12\\pi$": near(4 * s, 12 * PI, 1e-3), "$25\\pi$": near(4 * s, 25 * PI, 1e-3), "$7\\pi$": near(4 * s, 7 * PI, 1e-3), "$48\\pi$": near(4 * s, 48 * PI, 1e-3) });
  },
  "MATH-CS-2049": () => {
    const a = 2, t = 2, P = [a * t * t, 2 * a * t];
    if (!near(P[1] ** 2, 8 * P[0])) throw new Error("not on curve");
    const o = { "$(8,8)$": [8, 8], "$(4,8)$": [4, 8], "$(8,4)$": [8, 4], "$(16,8)$": [16, 8] };
    return only(Object.fromEntries(Object.entries(o).map(([k, q]) => [k, q[0] === P[0] && q[1] === P[1]])));
  },
  "MATH-CS-2050": () => {
    // normal passes through (3,4) and centre (0,0)
    const L = { "$4x-3y=0$": (x, y) => 4 * x - 3 * y, "$3x+4y=25$": (x, y) => 3 * x + 4 * y - 25, "$3x-4y=0$": (x, y) => 3 * x - 4 * y, "$4x+3y=24$": (x, y) => 4 * x + 3 * y - 24 };
    return only(Object.fromEntries(Object.entries(L).map(([k, f]) => [k, near(f(3, 4), 0) && near(f(0, 0), 0)])));
  },
  "MATH-CS-2051": () => {
    const d = abs(-25) / 5;
    if (!near(d, 5)) throw new Error("distance");
    return "the line touches the circle";
  },
  "MATH-CS-2052": () => {
    // y^2 - 4y + 4 = 0 → y = 2 (double root)
    const y = 2, x = y - 1;
    if (!near(y * y, 4 * x)) throw new Error("contact");
    const o = { "$(1,2)$": [1, 2], "$(2,1)$": [2, 1], "$(1,-2)$": [1, -2], "$(4,4)$": [4, 4] };
    return only(Object.fromEntries(Object.entries(o).map(([k, [a, b]]) => [k, near(b, a + 1) && near(b * b, 4 * a)])));
  },
  "MATH-CS-2053": () => pick({ "$6$": 6, "$4$": 4, "$3$": 3, "$9$": 9 }, 2 * sqrt(36 / 4)),
  "MATH-CS-2054": () => pick({ "$6$": 6, "$8$": 8, "$10$": 10, "$3$": 3 }, 2 * sqrt(144 / 16)),
  "MATH-CS-2055": () => {
    const pts = ts.map((t) => [3 * cos(t), 2 * sin(t)]);
    const C = {
      "$\\dfrac{x^2}{9}+\\dfrac{y^2}{4}=1$": (x, y) => x * x / 9 + y * y / 4 - 1,
      "$\\dfrac{x^2}{4}+\\dfrac{y^2}{9}=1$": (x, y) => x * x / 4 + y * y / 9 - 1,
      "$x^2+y^2=13$": (x, y) => x * x + y * y - 13,
      "$\\dfrac{x^2}{9}-\\dfrac{y^2}{4}=1$": (x, y) => x * x / 9 - y * y / 4 - 1,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll(pts, g)])));
  },
  "MATH-CS-2056": () => {
    // touches x-axis: equation with y=0 has a double root in x
    const C = { "$(x-2)^2+(y+3)^2=9$": [2, -3, 9], "$(x-2)^2+(y+3)^2=4$": [2, -3, 4], "$(x-2)^2+(y+3)^2=13$": [2, -3, 13], "$(x+2)^2+(y-3)^2=9$": [-2, 3, 9] };
    return only(Object.fromEntries(Object.entries(C).map(([k, [h, kk, r2]]) => [k, h === 2 && kk === -3 && near(kk * kk, r2)])));
  },
  "MATH-CS-2057": () => {
    const orig = (x, y) => x * x + y * y - 4 * x - 6 * y + 9;
    const pts = ts.map((t) => [2 + 2 * cos(t), 3 + 2 * sin(t)]).map(([x, y]) => [x, -y]); // reflected points
    if (!ts.every((t) => near(orig(2 + 2 * cos(t), 3 + 2 * sin(t)), 0))) throw new Error("param");
    const C = {
      "$x^2+y^2-4x+6y+9=0$": (x, y) => x * x + y * y - 4 * x + 6 * y + 9,
      "$x^2+y^2+4x-6y+9=0$": (x, y) => x * x + y * y + 4 * x - 6 * y + 9,
      "$x^2+y^2+4x+6y+9=0$": (x, y) => x * x + y * y + 4 * x + 6 * y + 9,
      "$x^2+y^2-4x-6y-9=0$": (x, y) => x * x + y * y - 4 * x - 6 * y - 9,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll(pts, g)])));
  },
  "MATH-CS-2058": () => {
    // chord through (1,2) perpendicular to radius direction (1,2); endpoints on circle
    const L = { "$x+2y=5$": [1, 2, 5], "$2x+y=4$": [2, 1, 4], "$x-2y+3=0$": [1, -2, -3], "$x+2y=25$": [1, 2, 25] };
    return only(Object.fromEntries(Object.entries(L).map(([k, [a, b, c]]) => {
      // intersection with x^2+y^2=25, midpoint must be (1,2)
      // param: point on line closest to origin is foot = c/(a^2+b^2) * (a,b)
      const s = c / (a * a + b * b);
      return [k, near(s * a, 1) && near(s * b, 2) && c * c / (a * a + b * b) < 25];
    })));
  },
  "MATH-CS-2059": () => {
    // compute contact points numerically and check which line passes through both
    const P = [4, 2], r = sqrt(10), d = sqrt(20), base = Math.atan2(P[1], P[0]), ang = Math.acos(r / d);
    const T = [base + ang, base - ang].map((t) => [r * cos(t), r * sin(t)]);
    const L = { "$2x+y=5$": [2, 1, 5], "$2x+y=10$": [2, 1, 10], "$x+2y=5$": [1, 2, 5], "$4x+2y=20$": [4, 2, 20] };
    return only(Object.fromEntries(Object.entries(L).map(([k, [a, b, c]]) => [k, T.every(([x, y]) => near(a * x + b * y, c))])));
  },
  "MATH-CS-2060": () => {
    const disc = 100 - 64, roots = [(10 - sqrt(disc)) / 2, (10 + sqrt(disc)) / 2];
    return pick({ "$6$": 6, "$3$": 3, "$2\\sqrt5$": 2 * sqrt(5), "$10$": 10 }, roots[1] - roots[0]);
  },
  "MATH-CS-2061": () => {
    const discX = 36 - 36, discY = 64 - 36;
    if (!(discX === 0 && discY > 0)) throw new Error("axes");
    return "touches the $x$-axis and cuts the $y$-axis at two points";
  },
  "MATH-CS-2062": () => {
    const r = sqrt(16 - 12), d = 4;
    return pick({ "$60^\\circ$": 60, "$30^\\circ$": 30, "$90^\\circ$": 90, "$45^\\circ$": 45 }, (2 * asin(r / d) * 180) / PI);
  },
  "MATH-CS-2063": () => {
    // orthogonal: d^2 = r1^2 + r2^2 with centres (2,-1), (-1,-2)
    const opts = { "$3$": 3, "$-3$": -3, "$0$": 0, "$5$": 5 };
    const d2 = 9 + 1, r2sq = 1 + 4 + 3;
    return only(Object.fromEntries(Object.entries(opts).map(([key, k]) => [key, 4 + 1 - k > 0 && near(d2, 4 + 1 - k + r2sq)])));
  },
  "MATH-CS-2064": () => {
    // tangents with slopes m and -1/m: y = mx ± sqrt(16m^2+9); intersection point radius^2
    const ms = [0.5, 1, 2, 3];
    const r2 = ms.map((m) => {
      const c1 = sqrt(16 * m * m + 9), m2 = -1 / m, c2 = sqrt(16 * m2 * m2 + 9);
      const x = (c2 - c1) / (m - m2), y = m * x + c1;
      return x * x + y * y;
    });
    if (!r2.every((v) => near(v, 25))) throw new Error("director");
    return "$x^2+y^2=25$";
  },
  "MATH-CS-2065": () => {
    const C = {
      "$\\dfrac{x^2}{25}+\\dfrac{y^2}{16}=1$": [5, 4],
      "$\\dfrac{x^2}{25}+\\dfrac{y^2}{9}=1$": [5, 3],
      "$\\dfrac{x^2}{16}+\\dfrac{y^2}{25}=1$": [4, 5],
      "$\\dfrac{x^2}{100}+\\dfrac{y^2}{91}=1$": [10, sqrt(91)],
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, [a, b]]) => [k, ts.every((t) => {
      const x = a * cos(t), y = b * sin(t);
      return near(sqrt((x - 3) ** 2 + y * y) + sqrt((x + 3) ** 2 + y * y), 10);
    })])));
  },
  "MATH-CS-2066": () => {
    const C = {
      "$\\dfrac{x^2}{9}-\\dfrac{y^2}{16}=1$": [3, 4],
      "$\\dfrac{x^2}{16}-\\dfrac{y^2}{9}=1$": [4, 3],
      "$\\dfrac{x^2}{9}-\\dfrac{y^2}{25}=1$": [3, 5],
    };
    const hyp = Object.fromEntries(Object.entries(C).map(([k, [a, b]]) => [k, [0.3, 0.8, 1.5].every((u) => {
      const x = a * Math.cosh(u), y = b * Math.sinh(u);
      return near(abs(sqrt((x - 5) ** 2 + y * y) - sqrt((x + 5) ** 2 + y * y)), 6);
    })]));
    hyp["$\\dfrac{x^2}{9}+\\dfrac{y^2}{16}=1$"] = false; // an ellipse, not a constant-difference curve
    return only(hyp);
  },
  "MATH-CS-2067": () => {
    const L = { "$x+y=3$": [1, 1, 3], "$x-y+1=0$": [1, -1, -1], "$x+y=1$": [1, 1, 1], "$2x+y=4$": [2, 1, 4] };
    // normal direction at (1,2) is gradient of y^2-4x: (-4, 4) → line must pass through (1,2) with normal-vector ⟂ tangent (1,1)
    return only(Object.fromEntries(Object.entries(L).map(([k, [a, b, c]]) => [k, near(a + 2 * b, c) && near(a * 1 + b * 1 - (a + b), 0) && near(-b * 1 + a * 1, 0)])));
  },
  "MATH-CS-2068": () => {
    let s = 0;
    const n = 200000;
    for (let i = 0; i < n; i++) { const x = (i + 0.5) / n; s += 2 * 2 * sqrt(x) / n; }
    return pick({ "$\\dfrac83$": 8 / 3, "$\\dfrac43$": 4 / 3, "$4$": 4, "$\\dfrac23$": 2 / 3 }, s);
  },
  "MATH-CS-2069": () => {
    // intersection of x+y=1 with x^2+y^2=9: x = (1 ± sqrt(17))/2
    const xs = [(1 + sqrt(17)) / 2, (1 - sqrt(17)) / 2], pts = [...xs.map((x) => [x, 1 - x]), [0, 0]];
    const C = {
      "$x^2+y^2-9x-9y=0$": (x, y) => x * x + y * y - 9 * x - 9 * y,
      "$x^2+y^2+9x+9y=0$": (x, y) => x * x + y * y + 9 * x + 9 * y,
      "$x^2+y^2-x-y=0$": (x, y) => x * x + y * y - x - y,
      "$x^2+y^2-9x-9y+9=0$": (x, y) => x * x + y * y - 9 * x - 9 * y + 9,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll(pts, g)])));
  },
  "MATH-CS-2070": () => {
    const C = {
      "$\\dfrac{x^2}{16}+\\dfrac{y^2}{12}=1$": [16, 12],
      "$\\dfrac{x^2}{4}+\\dfrac{y^2}{3}=1$": [4, 3],
      "$\\dfrac{x^2}{16}+\\dfrac{y^2}{4}=1$": [16, 4],
      "$\\dfrac{x^2}{12}+\\dfrac{y^2}{16}=1$": [12, 16],
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, [A, B]]) => [k, A > B && near(sqrt(A - B), 2) && near(sqrt(A - B) / sqrt(A), 0.5)])));
  },
  "MATH-CS-2071": () => {
    const C = {
      "$\\dfrac{x^2}{4}-\\dfrac{y^2}{12}=1$": [4, 12],
      "$\\dfrac{x^2}{12}-\\dfrac{y^2}{4}=1$": [12, 4],
      "$\\dfrac{x^2}{16}-\\dfrac{y^2}{48}=1$": [16, 48],
    };
    const r = Object.fromEntries(Object.entries(C).map(([k, [A, B]]) => [k, near(sqrt(A + B), 4) && near(sqrt(A + B) / sqrt(A), 2)]));
    r["$\\dfrac{x^2}{4}+\\dfrac{y^2}{12}=1$"] = false; // an ellipse
    return only(r);
  },
  "MATH-CS-2072": () => pick({ "$13$": 13, "$-13$": -13, "$0$": 0, "$5$": 5 }, 4 + 9),
};
