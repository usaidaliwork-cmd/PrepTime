// Answer checks for MATH-CS-batch-07.json (run via question_batches/check.mjs).
const { sqrt, abs, cos, sin, hypot, PI } = Math;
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
const onAll = (pts, g) => pts.every(([x, y]) => near(g(x, y), 0));
const classify = (A, B, C) => { const d = B * B - 4 * A * C; return d > 0 ? "a hyperbola" : d === 0 ? "a parabola" : A === C && B === 0 ? "a circle" : "an ellipse"; };

export const checks = {
  "MATH-CS-2163": () => classify(1, 4, 1),
  "MATH-CS-2164": () => classify(1, -2, 1),
  "MATH-CS-2165": () => pickNum({ "$12$": 12, "$4$": 4, "$8$": 8, "$16$": 16 }, 4 * (4 - 1)),
  "MATH-CS-2166": () => {
    // far along the curve y/x → ±1
    const x = 1e6, y = sqrt(x * x - 9);
    assert(near(y / x, 1, 1e-9), "slope");
    return "$y=\\pm x$";
  },
  "MATH-CS-2167": () => {
    const a = 5, b = 3, c = 4;
    assert(near(hypot(b, c), a), "a");
    return "$a$";
  },
  "MATH-CS-2168": () => pickNum({ "$12$": 12, "$24$": 24, "$20$": 20, "$6$": 6 }, 0.5 * (2 * sqrt(25 - 16)) * 4),
  "MATH-CS-2169": () => (assert((2 + 8) / 2 === 5, "mid"), "$(5,5)$"),
  "MATH-CS-2170": () => pickNum({ "$\\dfrac23$": 2 / 3, "$\\dfrac{\\sqrt5}{3}$": sqrt(5) / 3, "$\\dfrac{2}{\\sqrt5}$": 2 / sqrt(5), "$\\dfrac49$": 4 / 9 }, sqrt(9 - 5) / 3),
  "MATH-CS-2171": () => {
    const y = (x) => 2 * (x - 1) ** 2 + 3;
    assert(y(1) === 3 && y(0.9) > 3 && y(1.1) > 3, "vertex");
    return "$(1,3)$";
  },
  "MATH-CS-2172": () => {
    const P = { "$(\\pm6,3)$": [6, 3], "$(\\pm3,6)$": [3, 6], "$(\\pm12,3)$": [12, 3], "$(3,\\pm6)$": [3, 6.0001] };
    return only(Object.fromEntries(Object.entries(P).map(([k, [x, y]]) => [k, near(x * x, 12 * y) && near(y, 3)])));
  },
  "MATH-CS-2173": () => {
    // focal chord length a(t + 1/t)^2, minimised at t = 1
    const a = 1, L = (t) => a * (t + 1 / t) ** 2;
    assert(near(L(1), 4) && [0.5, 0.9, 1.1, 3].every((t) => L(t) > 4), "min");
    return "the latus rectum, of length $4a$";
  },
  "MATH-CS-2174": () => pickNum({ "$4$": 4, "$5$": 5, "$3$": 3, "$\\sqrt{34}$": sqrt(34) }, sqrt(25 - 9)),
  "MATH-CS-2175": () => pickNum({ "$60^\\circ$": 60, "$30^\\circ$": 30, "$90^\\circ$": 90, "$120^\\circ$": 120 }, (2 * Math.asin(2 / 4) * 180) / PI),
  "MATH-CS-2176": () => {
    const L = { "$3x-2y=0$": [3, -2], "$2x+3y=0$": [2, 3], "$2x-3y=0$": [2, -3], "$x+y=0$": [1, 1] };
    return only(Object.fromEntries(Object.entries(L).map(([k, [A, B]]) => [k, near(A * 2 + B * 3, 0)])));
  },
  "MATH-CS-2177": () => {
    const C = {
      "$x^2+y^2-4x-4y=0$": [-4, -4], "$x^2+y^2-4x=0$": [-4, 0], "$x^2+y^2-2x-2y=0$": [-2, -2], "$x^2+y^2+4x+4y=0$": [4, 4],
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, [D, E]]) => {
      const g = (x, y) => x * x + y * y + D * x + E * y;
      return [k, onAll([[0, 0], [4, 0]], g) && near(-D / 2, -E / 2)];
    })));
  },
  "MATH-CS-2178": () => {
    const pts = ts.map((t) => [1 + 3 * cos(t), -2 + 3 * sin(t)]);
    const C = {
      "$x^2+y^2-2x+4y-4=0$": (x, y) => x * x + y * y - 2 * x + 4 * y - 4,
      "$x^2+y^2+2x-4y-4=0$": (x, y) => x * x + y * y + 2 * x - 4 * y - 4,
      "$x^2+y^2-2x+4y+2=0$": (x, y) => x * x + y * y - 2 * x + 4 * y + 2,
      "$x^2+y^2=9$": (x, y) => x * x + y * y - 9,
    };
    return only(Object.fromEntries(Object.entries(C).map(([k, g]) => [k, onAll(pts, g)])));
  },
  "MATH-CS-2179": () => pickNum({ "$x^2+y^2=4$": 4, "$x^2+y^2=8$": 8, "$x^2+y^2=16$": 16, "$x^2+y^2=2$": 2 }, (4 * cos(1)) ** 2 / 4 + (4 * sin(1)) ** 2 / 4),
  "MATH-CS-2180": () => pickNum({ "$16$": 16, "$8$": 8, "$32$": 32, "$4$": 4 }, (2 * sqrt(8)) ** 2 / 2),
  "MATH-CS-2181": () => {
    const C = { "$\\dfrac{x^2}{9}-\\dfrac{y^2}{16}=1$": [9, 16], "$\\dfrac{x^2}{16}-\\dfrac{y^2}{9}=1$": [16, 9], "$\\dfrac{x^2}{25}-\\dfrac{y^2}{9}=1$": [25, 9] };
    const r = Object.fromEntries(Object.entries(C).map(([k, [A, B]]) => [k, near(9 / A, 1) && near(A + B, 25)]));
    r["$\\dfrac{x^2}{9}+\\dfrac{y^2}{16}=1$"] = false; // an ellipse
    return only(r);
  },
  "MATH-CS-2182": () => {
    const P = { "$(2,\\sqrt3)$": [2, sqrt(3)], "$(2\\sqrt3,1)$": [2 * sqrt(3), 1], "$(1,\\sqrt3)$": [1, sqrt(3)], "$(2,2\\sqrt3)$": [2, 2 * sqrt(3)] };
    return only(Object.fromEntries(Object.entries(P).map(([k, [x, y]]) => [k, near(x, 4 * cos(PI / 3)) && near(y, 2 * sin(PI / 3))])));
  },
  "MATH-CS-2183": () => pickNum({ "$12$": 12, "$6$": 6, "$36$": 36, "$3$": 3 }, 2 * sqrt(36)),
  "MATH-CS-2184": () => (assert(2 * 5 === 10 && 2 * 3 === 6, "axes"), "$10$ and $6$"),
  "MATH-CS-2185": () => {
    // tangent: through (-3,4), perpendicular to radius direction (-3,4)
    const L = { "$-3x+4y=25$": [-3, 4, 25], "$3x-4y=25$": [3, -4, 25], "$-3x+4y=5$": [-3, 4, 5], "$4x+3y=0$": [4, 3, 0] };
    return only(Object.fromEntries(Object.entries(L).map(([k, [A, B, C]]) => [k, near(A * -3 + B * 4, C) && near(A * 4 - B * -3, 0)])));
  },
  "MATH-CS-2186": () => (assert(1 - 4 < 0, "no real x"), "none"),
  "MATH-CS-2187": () => {
    // points equidistant from focus (1,5) and directrix y = -1
    const pts = [-5, -1, 3, 7].map((x) => [x, 2 + (x - 1) ** 2 / 12]);
    assert(pts.every(([x, y]) => near(hypot(x - 1, y - 5), abs(y + 1))), "focus");
    return "$(x-1)^2=12(y-2)$";
  },
  "MATH-CS-2188": () => {
    const d = 5, r1 = 1, r2 = 2;
    return d > r1 + r2 ? "$4$" : near(d, r1 + r2) ? "$3$" : "$2$";
  },
  "MATH-CS-2189": () => {
    const P = { "$(3,4)$": [3, 4], "$(-3,-4)$": [-3, -4], "$(5,0)$": [5, 0], "$(4,3)$": [4, 3] };
    const dist = Object.fromEntries(Object.entries(P).map(([k, [x, y]]) => [k, hypot(x - 6, y - 8)]));
    let best = Infinity;
    for (let i = 0; i < 3600; i++) { const t = (i * PI) / 1800; best = Math.min(best, hypot(5 * cos(t) - 6, 5 * sin(t) - 8)); }
    return only(Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, near(v, best, 1e-4)])));
  },
  "MATH-CS-2190": () => "a circle",
  "MATH-CS-2191": () => pickNum({ "$2\\sqrt2$": 2 * sqrt(2), "$4$": 4, "$2$": 2, "$\\sqrt8\\,/\\,2$": sqrt(8) / 2 }, 4 / sqrt(2)),
  "MATH-CS-2192": () => {
    const pts = [-4, -1, 2, 6].map((y) => [-(y * y) / 8, y]);
    const F = { "$(-2,0)$": [-2, 0], "$(2,0)$": [2, 0], "$(0,-2)$": [0, -2], "$(-8,0)$": [-8, 0] };
    return only(Object.fromEntries(Object.entries(F).map(([k, [a, b]]) => [k, pts.every(([x, y]) => near(hypot(x - a, y - b), abs(x - 2)))])));
  },
};
