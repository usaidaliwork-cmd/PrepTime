// Answer checks for MATH-CS-batch-02.json (run via question_batches/check.mjs).
const near = (a, b) => Math.abs(a - b) < 1e-9;
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
// circle x^2+y^2+2gx+2fy+c=0 -> centre, radius
const circle = (g, f, c) => ({ h: -g, k: -f, r: Math.sqrt(g * g + f * f - c) });
// points on ellipse/hyperbola for checking focal properties
const ellipsePoint = (a, b, t) => [a * Math.cos(t), b * Math.sin(t)];

export const checks = {
  "MATH-CS-2013": () => {
    const { h, k, r } = circle(-3, 4, 0);
    assert(h === 3 && k === -4 && near(r, 5), "radius");
    return "$5$";
  },
  "MATH-CS-2014": () => {
    // x^2+y^2-6x+2y-3=0 must pass through both ends, and the ends must be diametrically opposite
    const S = (x, y) => x * x + y * y - 6 * x + 2 * y - 3;
    assert(near(S(1, 2), 0) && near(S(5, -4), 0), "ends not on circle");
    const { h, k } = circle(-3, 1, -3);
    assert(near(h, 3) && near(k, -1), "midpoint is not the centre");
    return "$x^2+y^2-6x+2y-3=0$";
  },
  "MATH-CS-2015": () => {
    const S1 = 16 + 25 - 16 - 30 + 9;
    assert(S1 > 0, "not outside");
    return "outside the circle";
  },
  "MATH-CS-2016": () => {
    // tangent at (3,-4) is perpendicular to the radius (3,-4): direction (4,3)
    assert(near(3 * 3 - 4 * -4, 25), "point not on tangent");
    assert(near(3 * 4 + -4 * 3, 0), "not perpendicular to radius");
    return "$3x-4y=25$";
  },
  "MATH-CS-2017": () => {
    // distance from origin to y=2x+c equals 3
    const c = 3 * Math.sqrt(5);
    assert(near(Math.abs(c) / Math.sqrt(5), 3), "distance");
    return "$y=2x\\pm3\\sqrt{5}$";
  },
  "MATH-CS-2018": () => {
    const pts = [[0, 0], [4, 0], [0, 6]];
    for (const [x, y] of pts) assert(near(Math.hypot(x - 2, y - 3), Math.sqrt(13)), "not equidistant");
    return "$\\sqrt{13}$";
  },
  "MATH-CS-2019": () => {
    const { h, k, r } = circle(-1, -2, -4);
    const d = Math.hypot(5 - h, 5 - k);
    assert(near(r, 3) && near(d, 5), "centre distance");
    return "$2$";
  },
  "MATH-CS-2020": () => {
    // points on x^2=-12y are equidistant from (0,-3) and y=3
    for (const x of [-6, 0, 3, 12]) {
      const y = -(x * x) / 12;
      assert(near(Math.hypot(x, y + 3), Math.abs(y - 3)), `x=${x}`);
    }
    return "$x^2=-12y$";
  },
  "MATH-CS-2021": () => {
    for (const y of [-4, 2]) assert(near(y * y, (-y) * (-y)), "symmetry");
    return "$y=0$";
  },
  "MATH-CS-2022": () => {
    // y = x - 2 with y^2 = 8x -> x^2 - 12x + 4 = 0
    const s = Math.sqrt(144 - 16);
    const x1 = (12 + s) / 2, x2 = (12 - s) / 2;
    const len = Math.hypot(x1 - x2, (x1 - 2) - (x2 - 2));
    assert(near(len, 16), `length ${len}`);
    return "$16$";
  },
  "MATH-CS-2023": () => {
    // y = x + 3 meets y^2 = 12x only at (3,6): (x+3)^2 = 12x -> (x-3)^2 = 0
    assert(near(6 * 6, 12 * 3), "point not on parabola");
    assert(near((-6) ** 2 - 4 * 9, 0), "not a double root");
    return "$y=x+3$";
  },
  "MATH-CS-2024": () => {
    for (const t of [0.3, 1.1, 2.5]) {
      const [x, y] = ellipsePoint(5, 4, t);
      assert(near(Math.hypot(x - 3, y) + Math.hypot(x + 3, y), 10), "focal sum");
    }
    return "$(\\pm3,0)$";
  },
  "MATH-CS-2025": () => {
    for (const t of [0.2, 1.7, 4]) {
      const [x, y] = ellipsePoint(5, 3, t);
      assert(near(Math.hypot(x - 4, y) + Math.hypot(x + 4, y), 10), "focal sum");
    }
    return "$10$";
  },
  "MATH-CS-2026": () => {
    // at x = c = sqrt5, y = ±b^2/a
    const c = Math.sqrt(5), y = Math.sqrt(4 * (1 - (c * c) / 9));
    assert(near(2 * y, 8 / 3), `LR ${2 * y}`);
    return "$\\dfrac83$";
  },
  "MATH-CS-2027": () => {
    const a = 2, b = Math.sqrt(2); // b^2 = a^2/2
    assert(near((2 * b * b) / a, a), "condition");
    const e = Math.sqrt(1 - (b * b) / (a * a));
    assert(near(e, 1 / Math.sqrt(2)), `e ${e}`);
    return "$\\dfrac{1}{\\sqrt2}$";
  },
  "MATH-CS-2028": () => {
    for (const t of [0.4, 2.2]) {
      const [x, y] = ellipsePoint(3, 5, t); // x^2/9 + y^2/25 = 1
      assert(near(Math.hypot(x, y - 4) + Math.hypot(x, y + 4), 10), "focal sum");
    }
    return "$\\dfrac{x^2}{9}+\\dfrac{y^2}{25}=1$";
  },
  "MATH-CS-2029": () => {
    // far along the curve, y/x -> 3/4
    const x = 1e6, y = 3 * Math.sqrt((x * x) / 16 - 1);
    assert(Math.abs(y / x - 0.75) < 1e-9, "slope");
    return "$y=\\pm\\dfrac34x$";
  },
  "MATH-CS-2030": () => {
    for (const x of [3, 5, 9]) {
      const y = 4 * Math.sqrt((x * x) / 9 - 1);
      assert(near(Math.abs(Math.hypot(x - 5, y) - Math.hypot(x + 5, y)), 6), "focal difference");
    }
    return "$\\dfrac{x^2}{9}-\\dfrac{y^2}{16}=1$";
  },
  "MATH-CS-2031": () => {
    // foci (0, ±c) with c^2 = 9 + 16; e = c/a, a = 3
    const e = Math.sqrt(9 + 16) / 3;
    for (const y of [3, 6]) {
      const x = 4 * Math.sqrt((y * y) / 9 - 1);
      assert(near(Math.abs(Math.hypot(x, y - 5) - Math.hypot(x, y + 5)), 6), "focal difference");
    }
    assert(near(e, 5 / 3), `e ${e}`);
    return "$\\dfrac53$";
  },
  "MATH-CS-2032": () => {
    const m1 = 1, m2 = -1;
    assert(near(m1 * m2, -1), "not perpendicular");
    return "$90^\\circ$";
  },
  "MATH-CS-2033": () => {
    // expanded form of 9(x-1)^2 - 4(y+2)^2 - 36 must equal the given polynomial
    const P = (x, y) => 9 * x * x - 4 * y * y - 18 * x - 16 * y - 43;
    const Q = (x, y) => 9 * (x - 1) ** 2 - 4 * (y + 2) ** 2 - 36;
    for (const [x, y] of [[0, 0], [2, 5], [-3, 1]]) assert(near(P(x, y), Q(x, y)), "expansion");
    return "a hyperbola";
  },
  "MATH-CS-2034": () => {
    const hyper = (k) => (9 - k) * (k - 4) < 0;
    assert(hyper(0) && hyper(3.9) && hyper(10) && !hyper(5) && !hyper(8.9), "ranges");
    return "$k<4$ or $k>9$";
  },
  "MATH-CS-2035": () => {
    // distance to focus (3,0) = e * distance to x = 25/3
    for (const t of [0.5, 2]) {
      const [x, y] = ellipsePoint(5, 4, t);
      assert(near(Math.hypot(x - 3, y), 0.6 * Math.abs(x - 25 / 3)), "directrix property");
    }
    return "$x=\\dfrac{25}{3}$";
  },
  "MATH-CS-2036": () => {
    const a = circle(-2, 3, -3), b = circle(-2, 3, 9);
    assert(a.h === b.h && a.k === b.k && near(b.r, 2), "concentric radius 2");
    return "$x^2+y^2-4x+6y+9=0$";
  },
  "MATH-CS-2037": () => {
    const on2 = (x, y) => near(x * x + y * y - 12 * x + 11, 0);
    assert(on2(3, 4) && on2(3, -4) && near(9 + 16, 25), "intersection points");
    return "$8$";
  },
  "MATH-CS-2038": () => {
    assert(near(circle(1, -2, -4).r, 3), "radius");
    return "$-4$";
  },
  "MATH-CS-2039": () => {
    // lowest point of y = (x-2)^2/4 - 1
    assert(near((2 - 2) ** 2 / 4 - 1, -1), "vertex");
    return "$(2,-1)$";
  },
  "MATH-CS-2040": () => {
    // at the focus x = 5: y^2 = 100 -> y = ±10, chord 20
    assert(near(2 * Math.sqrt(20 * 5), 20), "latus rectum");
    return "$20$";
  },
  "MATH-CS-2041": () => {
    // points equidistant from focus (3,2) and directrix x = -1
    for (const y of [-6, 2, 10]) {
      const x = 1 + ((y - 2) ** 2) / 8;
      assert(near(Math.hypot(x - 3, y - 2), x + 1), `y=${y}`);
    }
    return "$(y-2)^2=8(x-1)$";
  },
  "MATH-CS-2042": () => {
    const k = -1;
    assert(near(16 + 16 * k, 0), "discriminant");
    return "$-1$";
  },
};
