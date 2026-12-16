// Answer checks for MATH-CS-batch-01.json (run via question_batches/check.mjs).
const near = (a, b) => Math.abs(a - b) < 1e-9;

export const checks = {
  "MATH-CS-2001": () => {
    const S1 = 5 ** 2 + 3 ** 2 - 4 * 5 + 2 * 3 - 4;
    if (!near(Math.sqrt(S1), 4)) throw new Error(`tangent length ${Math.sqrt(S1)}`);
    return "$4$";
  },
  "MATH-CS-2002": () => {
    // (1-r)^2 + (2-r)^2 = r^2  ->  roots of r^2 - 6r + 5
    const roots = [];
    for (let r = 0.5; r <= 10; r += 0.5) if (near((1 - r) ** 2 + (2 - r) ** 2, r * r)) roots.push(r);
    if (roots.join() !== "1,5") throw new Error(`roots ${roots}`);
    return "$6$";
  },
  "MATH-CS-2003": () => {
    const a = 3, x = 7 - a, y = Math.sqrt(12 * x);
    if (!near(Math.hypot(x - a, y), 7)) throw new Error("focal distance");
    if (!near(y, 4 * Math.sqrt(3))) throw new Error(`y ${y}`);
    return "$4\\sqrt{3}$";
  },
  "MATH-CS-2004": () => {
    const e = 0.5, a = (16 * e) / 2, b2 = a * a * (1 - e * e);
    if (!(near(a * a, 16) && near(b2, 12))) throw new Error(`a2 ${a * a} b2 ${b2}`);
    return "$\\dfrac{x^2}{16}+\\dfrac{y^2}{12}=1$";
  },
  "MATH-CS-2005": () => {
    const b = 3, e = 5 / 4, a = Math.sqrt((b * b) / (e * e - 1));
    if (!near(a, 4) || !near((2 * b * b) / a, 4.5)) throw new Error(`a ${a}`);
    return "$\\dfrac92$";
  },
  "MATH-CS-2006": () => {
    // gradient of x^2+4y^2-2x+16y+13 is zero at the centre
    const [h, k] = [1, -2];
    if (!(near(2 * h - 2, 0) && near(8 * k + 16, 0))) throw new Error("centre");
    // and it is a real ellipse: value at centre is negative
    if (!(h * h + 4 * k * k - 2 * h + 16 * k + 13 < 0)) throw new Error("not a real ellipse");
    return "$(1,-2)$";
  },
  "MATH-CS-2007": () => {
    // substitute y = mx+2 into y^2 = 8x: m^2x^2 + (4m-8)x + 4 = 0, discriminant 0
    const m = 1, disc = (4 * m - 8) ** 2 - 4 * m * m * 4;
    if (!near(disc, 0)) throw new Error(`disc ${disc}`);
    return "$1$";
  },
  "MATH-CS-2008": () => {
    // substitute y = x+c into x^2/9 + y^2/16 = 1: 25x^2 + 18cx + 9c^2 - 144 = 0
    for (const c of [5, -5]) {
      const disc = (18 * c) ** 2 - 4 * 25 * (9 * c * c - 144);
      if (!near(disc, 0)) throw new Error(`c ${c} disc ${disc}`);
    }
    return "$\\pm 5$";
  },
  "MATH-CS-2009": () => {
    // intersect x+y=1 with x^2+y^2=9: 2x^2-2x-8=0
    const r = Math.sqrt(4 + 64) / 4;
    const x1 = 0.5 + r, x2 = 0.5 - r;
    const len = Math.hypot(x1 - x2, (1 - x1) - (1 - x2));
    if (!near(len, Math.sqrt(34))) throw new Error(`len ${len}`);
    return "$\\sqrt{34}$";
  },
  "MATH-CS-2010": () => {
    const r1 = 4, r2 = Math.sqrt(9 + 16 - 16), d = Math.hypot(3, 4);
    if (!(Math.abs(r1 - r2) < d && d < r1 + r2)) throw new Error("not intersecting");
    return "$2$";
  },
  "MATH-CS-2011": () => {
    // point (4,2): distance to focus equals distance to directrix x=0 for points on the curve
    const pts = [[2, 2], [4, 6], [4, -2], [10, 10]];
    for (const [x, y] of pts) {
      if (!near(y * y - 4 * y - 8 * x + 20, 0)) throw new Error(`(${x},${y}) not on curve`);
      if (!near(Math.hypot(x - 4, y - 2), x - 0)) throw new Error(`focus fails at (${x},${y})`);
    }
    return "$(4,2)$";
  },
  "MATH-CS-2012": () => {
    const a = 3, e = Math.sqrt(2);
    if (!near(2 * a * e, 2 * ((2 * a) / e))) throw new Error("ratio");
    return "$\\sqrt2$";
  },
};
