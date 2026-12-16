// Templates for the common medium Maths families. Most return { value, text }: gen.mjs
// checks that the marked option has that numeric value and no other option does. The
// final value in the text is the marked option itself (ans), so the working ends on
// exactly what the student sees.
const $ = (x) => `$${x}$`;
const neg = (n) => (n < 0 ? `(${n})` : `${n}`);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (p, q) => {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(p, q) || 1;
  [p, q] = [p / g, q / g];
  return q === 1 ? `${p}` : p < 0 ? `-\\dfrac{${-p}}{${q}}` : `\\dfrac{${p}}{${q}}`;
};
const fracPi = (p, q) => {
  const g = gcd(p, q);
  [p, q] = [p / g, q / g];
  const top = p === 1 ? "\\pi" : `${p}\\pi`;
  return q === 1 ? top : `\\dfrac{${top}}{${q}}`;
};
const D2R = Math.PI / 180;
const SIN = { 0: "0", 30: "\\dfrac{1}{2}", 45: "\\dfrac{\\sqrt{2}}{2}", 60: "\\dfrac{\\sqrt{3}}{2}", 90: "1", 120: "\\dfrac{\\sqrt{3}}{2}", 135: "\\dfrac{\\sqrt{2}}{2}", 150: "\\dfrac{1}{2}", 180: "0" };
const COS = { 0: "1", 30: "\\dfrac{\\sqrt{3}}{2}", 45: "\\dfrac{\\sqrt{2}}{2}", 60: "\\dfrac{1}{2}", 90: "0", 120: "-\\dfrac{1}{2}", 135: "-\\dfrac{\\sqrt{2}}{2}", 150: "-\\dfrac{\\sqrt{3}}{2}", 180: "-1" };
const TAN = { 30: "\\dfrac{1}{\\sqrt{3}}", 45: "1", 60: "\\sqrt{3}" };
const need = (tbl, a) => {
  if (!(a in tbl)) throw new Error(`no exact value for ${a} degrees`);
  return tbl[a];
};
const isInt = (x) => Math.abs(x - Math.round(x)) < 1e-9;

// Components [x, y, z] of a vector written like -3\hat{i}+\hat{j}.
const vec = (str) => {
  const v = { i: 0, j: 0, k: 0 };
  for (const t of str.matchAll(/([+-]?)(\d*)\\hat\{([ijk])\}/g)) v[t[3]] = (t[1] === "-" ? -1 : 1) * (t[2] ? +t[2] : 1);
  return [v.i, v.j, v.k];
};

export const mediumTemplates = [
  {
    name: "which infinite GP converges",
    match: /Which of the following infinite geometric series has a finite sum\?/,
    solve: (q, m, ans, num) => {
      const rs = q.options.map((o) => {
        const r = o.match(/\((.+?)\)\+/);
        if (!r) throw new Error("cannot read ratio");
        return r[1];
      });
      const good = rs.map((r) => Math.abs(num(r)) < 1);
      if (good.filter(Boolean).length !== 1) throw new Error("not exactly one convergent option");
      const i = good.indexOf(true);
      return {
        answer: q.options[i],
        text:
          `An infinite geometric series has a finite sum only when the common ratio satisfies ${$("|r|<1")}.\n` +
          `The ratios in the options are ${rs.map((r) => $(r)).join(", ")}.\n` +
          `Only ${$(`r=${rs[i]}`)} has ${$("|r|<1")}, so that series converges; the others grow without limit (or swing with growing size).`,
      };
    },
  },
  {
    name: "sector arc length",
    match: /A sector of a circle has radius (\d+) cm and central angle \$(\d+)\^\\circ\$\. Find the length of its arc\./,
    solve: (q, m, ans) => {
      const [r, t] = [+m[1], +m[2]];
      return {
        value: (r * t * Math.PI) / 180,
        text:
          `Arc length uses the angle in radians: ${$(`${t}^\\circ=${t}\\times\\dfrac{\\pi}{180}=${fracPi(t, 180)}`)}.\n` +
          `${$(`l=r\\theta=${r}\\times${fracPi(t, 180)}=${ans}`)}.`,
      };
    },
  },
  {
    name: "sector area",
    match: /A sector of a circle has radius (\d+) cm and central angle \$(\d+)\^\\circ\$\. Find its area\./,
    solve: (q, m, ans) => {
      const [r, t] = [+m[1], +m[2]];
      return {
        value: (r * r * t * Math.PI) / 360,
        text:
          `Convert the angle to radians: ${$(`${t}^\\circ=${fracPi(t, 180)}`)}.\n` +
          `${$(`A=\\dfrac12r^2\\theta=\\dfrac12\\times${r * r}\\times${fracPi(t, 180)}=${ans}`)}.`,
      };
    },
  },
  {
    name: "pole and shadow",
    match: /A pole (\d+) m high casts a shadow when the angle of elevation of the sun is \$(\d+)\^\\circ\$\. Find the length of the shadow\./,
    solve: (q, m, ans) => {
      const [h, t] = [+m[1], +m[2]];
      return {
        value: h / Math.tan(t * D2R),
        text:
          `The pole, its shadow and the sun's ray form a right triangle, with the angle ${$(`${t}^\\circ`)} at the tip of the shadow.\n` +
          `${$(`\\tan${t}^\\circ=\\dfrac{\\text{height}}{\\text{shadow}}`)}, so shadow ${$(`=\\dfrac{${h}}{\\tan${t}^\\circ}=\\dfrac{${h}}{${need(TAN, t)}}=${ans}`)}.`,
      };
    },
  },
  {
    name: "tower height from a distance",
    match: /From a point (\d+) m from the foot of a tower, the angle of elevation of its top is \$(\d+)\^\\circ\$\. Find the height of the tower\./,
    solve: (q, m, ans) => {
      const [d, t] = [+m[1], +m[2]];
      return {
        value: d * Math.tan(t * D2R),
        text:
          `The height is opposite the angle and the distance is adjacent, so ${$(`\\tan${t}^\\circ=\\dfrac{h}{${d}}`)}.\n` +
          `${$(`h=${d}\\tan${t}^\\circ=${d}\\times${need(TAN, t)}=${ans}`)}.`,
      };
    },
  },
  {
    name: "kite string",
    match: /A kite is flying at a height of (\d+) m above the ground\. If the string makes an angle of \$(\d+)\^\\circ\$ with the horizontal ground, find the length of the string\./,
    solve: (q, m, ans) => {
      const [h, t] = [+m[1], +m[2]];
      return {
        value: h / Math.sin(t * D2R),
        text:
          `The string is the hypotenuse and the height is opposite the angle: ${$(`\\sin${t}^\\circ=\\dfrac{${h}}{L}`)}.\n` +
          `${$(`L=\\dfrac{${h}}{\\sin${t}^\\circ}=\\dfrac{${h}}{${need(SIN, t)}}=${ans}`)}.`,
      };
    },
  },
  {
    name: "ladder at an angle",
    match: /A ladder (\d+) m long leans against a vertical wall and makes an angle of \$(\d+)\^\\circ\$ with the ground\. How high up the wall does it reach\?/,
    solve: (q, m, ans) => {
      const [L, t] = [+m[1], +m[2]];
      return {
        value: L * Math.sin(t * D2R),
        text:
          `The ladder is the hypotenuse; the height up the wall is opposite the angle with the ground.\n` +
          `${$(`h=${L}\\sin${t}^\\circ=${L}\\times${need(SIN, t)}=${ans}`)}.`,
      };
    },
  },
  {
    name: "law of cosines, side",
    match: /In triangle \$ABC\$, \$a=(\d+)\$ cm, \$b=(\d+)\$ cm and the included angle \$C=(\d+)\^\\circ\$\. Find side \$c\$\./,
    solve: (q, m, ans) => {
      const [a, b, C] = [+m[1], +m[2], +m[3]];
      const c2 = a * a + b * b - 2 * a * b * Math.cos(C * D2R);
      const c2s = isInt(c2) ? `=${Math.round(c2)}` : "";
      return {
        value: Math.sqrt(c2),
        text:
          `Two sides and the included angle are known, so use the law of cosines: ${$("c^2=a^2+b^2-2ab\\cos C")}.\n` +
          `${$(`c^2=${a * a}+${b * b}-2(${a})(${b})\\left(${need(COS, C)}\\right)${c2s}`)}.\n` +
          `So ${$(`c=${ans}`)}.`,
      };
    },
  },
  {
    name: "law of cosines, angle",
    match: /The sides of a triangle are \$a=(\d+)\$, \$b=(\d+)\$ and \$c=(\d+)\$\. Find the angle opposite to side \$c\$\./,
    solve: (q, m, ans) => {
      const [a, b, c] = [+m[1], +m[2], +m[3]];
      const top = a * a + b * b - c * c, bot = 2 * a * b;
      const C = Math.acos(top / bot) / D2R;
      return {
        value: C,
        text:
          `Use the law of cosines for the angle: ${$("\\cos C=\\dfrac{a^2+b^2-c^2}{2ab}")}.\n` +
          `${$(`\\cos C=\\dfrac{${a * a}+${b * b}-${c * c}}{2(${a})(${b})}=\\dfrac{${top}}{${bot}}=${frac(top, bot)}`)}.\n` +
          `So ${$(`C=${ans}`)}.`,
      };
    },
  },
  {
    name: "law of sines",
    match: /In triangle \$ABC\$, \$A=(\d+)\^\\circ\$, \$B=(\d+)\^\\circ\$ and side \$a=(\d+)\$ cm\. Find side \$b\$\./,
    solve: (q, m, ans) => {
      const [A, B, a] = [+m[1], +m[2], +m[3]];
      return {
        value: (a * Math.sin(B * D2R)) / Math.sin(A * D2R),
        text:
          `Law of sines: ${$("\\dfrac{a}{\\sin A}=\\dfrac{b}{\\sin B}")}, so ${$("b=\\dfrac{a\\sin B}{\\sin A}")}.\n` +
          `${$(`b=\\dfrac{${a}\\times${need(SIN, B)}}{${need(SIN, A)}}=${ans}`)}.`,
      };
    },
  },
  {
    name: "Heron area",
    match: /Using Heron's formula, find the area of the triangle whose sides are (\d+) cm, (\d+) cm and (\d+) cm\./,
    solve: (q, m, ans) => {
      const [a, b, c] = [+m[1], +m[2], +m[3]];
      const s = (a + b + c) / 2, P = s * (s - a) * (s - b) * (s - c);
      return {
        value: Math.sqrt(P),
        text:
          `Semi-perimeter ${$(`s=\\dfrac{${a}+${b}+${c}}{2}=${s}`)}.\n` +
          `${$(`\\Delta=\\sqrt{s(s-a)(s-b)(s-c)}=\\sqrt{${s}\\cdot${s - a}\\cdot${s - b}\\cdot${s - c}}=\\sqrt{${P}}=${ans}`)}.`,
      };
    },
  },
  {
    name: "area from two sides and included angle",
    match: /Find the area of a triangle with two sides \$(\d+)\$ cm and \$(\d+)\$ cm enclosing an angle of \$(\d+)\^\\circ\$\./,
    solve: (q, m, ans) => {
      const [a, b, C] = [+m[1], +m[2], +m[3]];
      return {
        value: 0.5 * a * b * Math.sin(C * D2R),
        text:
          `Area of a triangle from two sides and the angle between them: ${$("\\Delta=\\dfrac12ab\\sin C")}.\n` +
          `${$(`\\Delta=\\dfrac12\\times${a}\\times${b}\\times${need(SIN, C)}=${ans}`)}.`,
      };
    },
  },
  {
    name: "piecewise function value",
    match: /Let \$f\(x\)=\\begin\{cases\}x\^(\d+),&x<(-?\d+)\\\\ (-?\d+)x([+-]\d+),&x\\ge(-?\d+)\\end\{cases\}\$\. Find \$f\((-?\d+)\)\$\./,
    solve: (q, m) => {
      const [n, p, a, c, , v] = [+m[1], +m[2], +m[3], +m[4], +m[5], +m[6]];
      if (v < p) {
        const val = v ** n;
        return {
          value: val,
          text: `A piecewise function uses the rule whose condition the input satisfies. Since ${$(`${v}<${p}`)}, use the first rule, ${$(`x^${n}`)}.\n${$(`f(${v})=${neg(v)}^${n}=${val}`)}.`,
        };
      }
      const val = a * v + c;
      return {
        value: val,
        text: `A piecewise function uses the rule whose condition the input satisfies. Since ${$(`${v}\\ge${p}`)}, use the second rule, ${$(`${a}x${m[4]}`)}.\n${$(`f(${v})=${a}(${v})${m[4]}=${val}`)}.`,
      };
    },
  },
  {
    name: "binomial estimate",
    match: /Estimate \$\((\d+\.\d+)\)\^\{(\d+)\}\$ using the first two terms of the binomial expansion\./,
    solve: (q, m, ans) => {
      const [b, n] = [+m[1], +m[2]];
      const x = Math.round((b - 1) * 1e6) / 1e6;
      return {
        value: 1 + n * x,
        text:
          `Write ${$(`${m[1]}=1${x < 0 ? "" : "+"}${x}`)}. For small ${$("x")}, ${$("(1+x)^n\\approx1+nx")}.\n` +
          `${$(`(${m[1]})^{${n}}\\approx1+${n}(${x})=${Math.round((1 + n * x) * 1e6) / 1e6}=${ans}`)}.`,
      };
    },
  },
  {
    name: "sum of k^2",
    match: /Evaluate \$\\sum_\{k=1\}\^\{(\d+)\}k\^2\$\./,
    solve: (q, m) => {
      const n = +m[1], v = (n * (n + 1) * (2 * n + 1)) / 6;
      return {
        value: v,
        text: `Use ${$("\\sum_{k=1}^{n}k^2=\\dfrac{n(n+1)(2n+1)}{6}")} with ${$(`n=${n}`)}.\n${$(`\\dfrac{${n}\\cdot${n + 1}\\cdot${2 * n + 1}}{6}=\\dfrac{${n * (n + 1) * (2 * n + 1)}}{6}=${v}`)}.`,
      };
    },
  },
  {
    name: "sum of k",
    match: /Evaluate \$\\sum_\{k=1\}\^\{(\d+)\}k\$\./,
    solve: (q, m) => {
      const n = +m[1], v = (n * (n + 1)) / 2;
      return {
        value: v,
        text: `Use ${$("\\sum_{k=1}^{n}k=\\dfrac{n(n+1)}{2}")} with ${$(`n=${n}`)}.\n${$(`\\dfrac{${n}\\cdot${n + 1}}{2}=${v}`)}.`,
      };
    },
  },
  {
    name: "sum of a linear term",
    match: /Evaluate \$\\sum_\{k=1\}\^\{(\d+)\}\((\d+)k([+-]\d+)\)\$\./,
    solve: (q, m) => {
      const [n, p, c] = [+m[1], +m[2], +m[3]];
      const S = (n * (n + 1)) / 2, v = p * S + c * n;
      return {
        value: v,
        text:
          `Split the sum: ${$(`\\sum(${p}k${m[3]})=${p}\\sum k${c < 0 ? "-" : "+"}${Math.abs(c)}\\cdot n`)}, with ${$(`\\sum_{k=1}^{${n}}k=\\dfrac{${n}\\cdot${n + 1}}{2}=${S}`)}.\n` +
          `${$(`${p}(${S})${c < 0 ? "-" : "+"}${Math.abs(c)}(${n})=${p * S}${c < 0 ? "-" : "+"}${Math.abs(c * n)}=${v}`)}.`,
      };
    },
  },
  {
    name: "chain rule power",
    match: /Find \$\\dfrac\{d\}\{dx\}\\left\[\((-?\d*)x([+-]\d+)?\)\^\{(\d+)\}\\right\]\$\./,
    solve: (q, m) => {
      const a = m[1] === "" ? 1 : m[1] === "-" ? -1 : +m[1];
      const inner = `${m[1]}x${m[2] ?? ""}`, n = +m[3], k = n * a;
      const pow = n - 1 === 1 ? "" : `^{${n - 1}}`;
      return {
        answer: $(`${k}(${inner})${pow}`),
        text:
          `Chain rule: bring down the power, lower it by one, then multiply by the derivative of the inside.\n` +
          `${$(`${n}(${inner})${pow}\\times(${a})=${k}(${inner})${pow}`)}.`,
      };
    },
  },
  {
    name: "singular 2x2 matrix",
    match: /For what value of \$k\$ is the matrix \$\\begin\{pmatrix\}(-?\d+)&(-?\d+)\\\\(-?\d+)&k\\end\{pmatrix\}\$ singular\?/,
    solve: (q, m) => {
      const [a, b, c] = [+m[1], +m[2], +m[3]];
      return {
        value: (b * c) / a,
        text:
          `A matrix is singular when its determinant is zero.\n` +
          `${$(`|A|=${a === 1 ? "" : a}k-(${b})(${c})=${a === 1 ? "" : a}k-${neg(b * c)}=0`)}, so ${$(`k=${frac(b * c, a)}`)}.`,
      };
    },
  },
  {
    name: "3x3 determinant",
    match: /Evaluate \$\\begin\{vmatrix\}(-?\d+)&(-?\d+)&(-?\d+)\\\\(-?\d+)&(-?\d+)&(-?\d+)\\\\(-?\d+)&(-?\d+)&(-?\d+)\\end\{vmatrix\}\$\./,
    solve: (q, m) => {
      const [a, b, c, d, e, f, g, h, i] = m.slice(1, 10).map(Number);
      const m1 = e * i - f * h, m2 = d * i - f * g, m3 = d * h - e * g;
      const v = a * m1 - b * m2 + c * m3;
      return {
        value: v,
        text:
          `Expand along the first row: ${$(`${neg(a)}(${e}\\cdot${neg(i)}-${neg(f)}\\cdot${neg(h)})-${neg(b)}(${d}\\cdot${neg(i)}-${neg(f)}\\cdot${neg(g)})+${neg(c)}(${d}\\cdot${neg(h)}-${neg(e)}\\cdot${neg(g)})`)}.\n` +
          `${$(`=${neg(a)}(${m1})-${neg(b)}(${m2})+${neg(c)}(${m3})=${a * m1}${-b * m2 < 0 ? "" : "+"}${-b * m2}${c * m3 < 0 ? "" : "+"}${c * m3}=${v}`)}.`,
      };
    },
  },
  {
    name: "section formula",
    match: /Find the point dividing the line segment from \$\((-?\d+),(-?\d+)\)\$ to \$\((-?\d+),(-?\d+)\)\$ internally in the ratio \$(\d+):(\d+)\$\./,
    solve: (q, m) => {
      const [x1, y1, x2, y2, p, r] = m.slice(1).map(Number);
      const X = p * x2 + r * x1, Y = p * y2 + r * y1;
      return {
        answer: $(`(${frac(X, p + r)},${frac(Y, p + r)})`),
        text:
          `Section formula for ratio ${$(`m:n=${p}:${r}`)}: ${$("P=\\left(\\dfrac{mx_2+nx_1}{m+n},\\dfrac{my_2+ny_1}{m+n}\\right)")}.\n` +
          `${$(`x=\\dfrac{${p}(${x2})+${r}(${x1})}{${p + r}}=${frac(X, p + r)}`)}, ${$(`y=\\dfrac{${p}(${y2})+${r}(${y1})}{${p + r}}=${frac(Y, p + r)}`)}.\n` +
          `So ${$(`P=(${frac(X, p + r)},${frac(Y, p + r)})`)}.`,
      };
    },
  },
  {
    name: "range of c - x^2",
    match: /Find the range of \$f\(x\)=(-?\d+)-x\^2\$\./,
    solve: (q, m) => ({
      answer: $(`(-\\infty,${m[1]}]`),
      text: `Since ${$("x^2\\ge0")}, ${$(`${m[1]}-x^2\\le${m[1]}`)}, with equality at ${$("x=0")}.\nAs ${$("|x|")} grows, ${$("f(x)")} falls without limit, so the range is ${$(`(-\\infty,${m[1]}]`)}.`,
    }),
  },
  {
    name: "integral, reversed limits",
    match: /^If \$\\displaystyle\\int_\{(-?\d+)\}\^\{(-?\d+)\}f\(x\)dx=(-?\d+)\$, find \$\\displaystyle\\int_\{(-?\d+)\}\^\{(-?\d+)\}f\(x\)dx\$\.$/,
    solve: (q, m) => {
      const [a, b, I, c, d] = m.slice(1).map(Number);
      if (!(a === d && b === c)) throw new Error("not a plain reversal");
      return {
        value: -I,
        text: `Swapping the limits of a definite integral changes its sign: ${$(`\\int_{${b}}^{${a}}f(x)dx=-\\int_{${a}}^{${b}}f(x)dx`)}.\nSo the answer is ${$(`-(${I})=${-I}`)}.`,
      };
    },
  },
  {
    name: "integral, f minus g",
    match: /If \$\\displaystyle\\int_\{(-?\d+)\}\^\{(-?\d+)\}f\(x\)dx=(-?\d+)\$ and \$\\displaystyle\\int_\{\1\}\^\{\2\}g\(x\)dx=(-?\d+)\$, find \$\\displaystyle\\int_\{\1\}\^\{\2\}\[f\(x\)-g\(x\)\]dx\$\./,
    solve: (q, m) => {
      const [F, G] = [+m[3], +m[4]];
      return {
        value: F - G,
        text: `Integration is linear: ${$("\\int[f-g]\\,dx=\\int f\\,dx-\\int g\\,dx")} over the same limits.\nSo the answer is ${$(`${F}-${neg(G)}=${F - G}`)}.`,
      };
    },
  },
  {
    name: "integral, joining intervals",
    match: /If \$\\displaystyle\\int_\{(-?\d+)\}\^\{(-?\d+)\}f\(x\)dx=(-?\d+)\$ and \$\\displaystyle\\int_\{\2\}\^\{(-?\d+)\}f\(x\)dx=(-?\d+)\$, find \$\\displaystyle\\int_\{\1\}\^\{\4\}f\(x\)dx\$\./,
    solve: (q, m) => {
      const [a, b, I, c, J] = m.slice(1).map(Number);
      return {
        value: I + J,
        text: `Adjacent intervals add: ${$(`\\int_{${a}}^{${c}}f\\,dx=\\int_{${a}}^{${b}}f\\,dx+\\int_{${b}}^{${c}}f\\,dx`)}.\nSo the answer is ${$(`${I}+${neg(J)}=${I + J}`)}.`,
      };
    },
  },
  {
    name: "discount then tax",
    match: /A shirt priced at Rs\. (\d+) is discounted by (\d+)% and then a (\d+)% sales tax is added to the discounted price\. What is the final price\?/,
    solve: (q, m, ans) => {
      const [P, d, t] = [+m[1], +m[2], +m[3]];
      const after = (P * (100 - d)) / 100;
      return {
        value: (after * (100 + t)) / 100,
        text:
          `After a ${d}% discount the price is ${$(`${P}\\times${frac(100 - d, 100)}=${after}`)}.\n` +
          `Adding ${t}% tax multiplies by ${$(frac(100 + t, 100))}: ${$(`${after}\\times${frac(100 + t, 100)}=${ans}`)} rupees.\n` +
          `(The two percentages are applied one after the other, not added.)`,
      };
    },
  },
  {
    name: "identity for ab/c",
    match: /For the binary operation \$a\*b=\\dfrac\{ab\}\{(\d+)\}\$ on \$\\mathbb\{R\}\$, what is the identity element/,
    solve: (q, m) => ({
      value: +m[1],
      text: `The identity ${$("e")} must satisfy ${$("a*e=a")} for every ${$("a")}: ${$(`\\dfrac{ae}{${m[1]}}=a`)}.\nDivide by ${$("a")} (for ${$("a\\ne0")}): ${$(`e=${m[1]}`)}.`,
    }),
  },
  {
    name: "identity for a+b+c",
    match: /For the binary operation \$a\*b=a\+b([+-]\d+)\$ on \$\\mathbb\{R\}\$, what is the identity element/,
    solve: (q, m) => ({
      value: -+m[1],
      text: `The identity ${$("e")} must satisfy ${$("a*e=a")} for every ${$("a")}: ${$(`a+e${m[1]}=a`)}.\nSo ${$(`e=${-+m[1]}`)}. Check: ${$(`a*(${-+m[1]})=a${-+m[1] < 0 ? "" : "+"}${-+m[1]}${m[1]}=a`)}.`,
    }),
  },
  {
    name: "bouncing ball",
    match: /A ball is dropped from a height of (\d+) m and rebounds to \$\\dfrac\{(\d+)\}\{(\d+)\}\$ of its previous height each time\. Find the total distance/,
    solve: (q, m) => {
      const [h, p, r] = [+m[1], +m[2], +m[3]];
      const qq = p / r, up = (h * qq) / (1 - qq);
      return {
        value: h + 2 * up,
        text:
          `The ball falls ${h} m, then each bounce goes up and comes down the same height.\n` +
          `Heights of the bounces: ${$(`${h}\\cdot${frac(p, r)}, ${h}\\cdot(${frac(p, r)})^2,\\ldots`)}, a geometric series with sum ${$(`\\dfrac{${h}\\cdot${frac(p, r)}}{1-${frac(p, r)}}=${Math.round(up * 1e6) / 1e6}`)}.\n` +
          `Total ${$(`=${h}+2\\times${Math.round(up * 1e6) / 1e6}=${Math.round((h + 2 * up) * 1e6) / 1e6}`)} m.`,
      };
    },
  },
  {
    name: "max/min of a sin(bx)+c",
    match: /What is the (minimum|maximum) value of \$y=(-?\d*)\\(sin|cos)\\,(.+?)([+-]\d+)?\$\?/,
    solve: (q, m) => {
      const a = m[2] === "" ? 1 : m[2] === "-" ? -1 : +m[2];
      const c = m[5] ? +m[5] : 0;
      const lo = c - Math.abs(a), hi = c + Math.abs(a);
      const want = m[1] === "minimum" ? lo : hi;
      return {
        value: want,
        text:
          "$\\" + m[3] + "\\," + m[4] + "$ takes every value from $-1$ to $1$, so $" + (m[2] || "") + "\\" + m[3] + "\\," + m[4] + "$ runs from $" + -Math.abs(a) + "$ to $" + Math.abs(a) + "$.\n" +
          (c ? (c > 0 ? "Adding $" + c : "Subtracting $" + -c) + "$: " : "So ") + "$y$ runs from $" + lo + "$ to $" + hi + "$: the " + m[1] + " is $" + want + "$.",
      };
    },
  },
  {
    name: "amplitude",
    match: /What is the amplitude of \$y=(-?\d*)\\(sin|cos)\\,(.+?)([+-]\d+)?\$\?/,
    solve: (q, m) => {
      const a = m[1] === "" ? 1 : m[1] === "-" ? -1 : +m[1];
      return {
        value: Math.abs(a),
        text:
          "For $y=a\\" + m[2] + " bx+c$ the amplitude is $|a|$: the factor inside changes only the period and $c$ only shifts the graph up or down.\n" +
          "Here $a=" + a + "$, so the amplitude is $|" + a + "|=" + Math.abs(a) + "$.",
      };
    },
  },
  {
    name: "period",
    match: /What is the period of \$y=(-?\d*)\\(sin|cos|tan)\\,(.+?)([+-]\d+)?\$\?/,
    solve: (q, m) => {
      const arg = m[3];
      let b, bs;
      if ((bs = arg.match(/^\\dfrac\{x\}\{(\d+)\}$/))) b = 1 / +bs[1];
      else if ((bs = arg.match(/^(\d*)x$/))) b = bs[1] ? +bs[1] : 1;
      else throw new Error("cannot read the argument");
      const base = m[2] === "tan" ? Math.PI : 2 * Math.PI;
      const bt = b < 1 ? "\\dfrac{1}{" + Math.round(1 / b) + "}" : "" + b;
      return {
        value: base / b,
        text:
          "$\\" + m[2] + "\\theta$ repeats every $" + (m[2] === "tan" ? "\\pi" : "2\\pi") + "$, so $\\" + m[2] + "(bx)$ repeats every $\\dfrac{" + (m[2] === "tan" ? "\\pi" : "2\\pi") + "}{|b|}$ (the amplitude and the shift do not matter).\n" +
          "Here $b=" + bt + "$, so the period is $\\dfrac{" + (m[2] === "tan" ? "\\pi" : "2\\pi") + "}{" + bt + "}=" + "{ANS}$.",
      };
    },
  },
  {
    name: "tan(A +/- B)",
    match: /If \$\\tan A=(.+?)\$ and \$\\tan B=(.+?)\$, find \$\\tan\(A([+-])B\)\$\./,
    solve: (q, m, ans, num) => {
      const rd = (t) => { const f = t.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/); return f ? [(f[1] ? -1 : 1) * +f[2], +f[3]] : [+t, 1]; };
      const [[a, b], [c, d]] = [rd(m[1]), rd(m[2])];
      const sg = m[3] === "+" ? 1 : -1;
      const tn = a * d + sg * c * b, td = b * d; // tanA +/- tanB = tn/td
      const bn = b * d - sg * a * c, bd = b * d; // 1 -/+ tanA tanB = bn/bd
      return {
        value: (tn / td) / (bn / bd),
        text:
          "$\\tan(A" + m[3] + "B)=\\dfrac{\\tan A" + m[3] + "\\tan B}{1" + (sg > 0 ? "-" : "+") + "\\tan A\\tan B}$.\n" +
          "Top: $" + m[1] + m[3] + (m[2].startsWith("-") ? "(" + m[2] + ")" : m[2]) + "=" + frac(tn, td) + "$. Bottom: $1" + (sg > 0 ? "-" : "+") + frac(Math.abs(a * c), b * d) + "=" + frac(bn, bd) + "$.\n" +
          "So $\\tan(A" + m[3] + "B)=" + frac(tn * bd, td * bn) + "$.",
      };
    },
  },
  {
    name: "extremes of a sin x + b cos x",
    match: /Find the (maximum|minimum) value of \$(-?\d+)\\sin x([+-]\d+)\\cos x\$\./,
    solve: (q, m) => {
      const [a, b] = [+m[2], +m[3]];
      const R = Math.sqrt(a * a + b * b);
      return {
        value: m[1] === "maximum" ? R : -R,
        text:
          "$a\\sin x+b\\cos x$ can be written as $R\\sin(x+\\alpha)$ with $R=\\sqrt{a^2+b^2}$, so it runs from $-R$ to $R$.\n" +
          "$R=\\sqrt{" + a * a + "+" + b * b + "}=\\sqrt{" + (a * a + b * b) + "}=" + R + "$, so the " + m[1] + " is $" + (m[1] === "maximum" ? R : -R) + "$.",
      };
    },
  },
  {
    name: "work done by a force vector",
    match: /A force \$\\vec F=([^$]+)\$ N displaces a body by \$\\vec d=([^$]+)\$ m\. Find the work done\./,
    solve: (q, m) => {
      const [F, d] = [vec(m[1]), vec(m[2])];
      const p = F.map((x, i) => x * d[i]);
      const W = p.reduce((a, b) => a + b, 0);
      return {
        value: W,
        text:
          "Work is the dot product $W=\\vec F\\cdot\\vec d=F_xd_x+F_yd_y+F_zd_z$.\n" +
          "$W=" + F.map((x, i) => neg(x) + "(" + d[i] + ")").join("+") + "=" + p.map(neg).join("+") + "=" + W + "$ J.",
      };
    },
  },
  {
    name: "midpoint position vector",
    match: /Points \$A\((-?\d+),(-?\d+)\)\$ and \$B\((-?\d+),(-?\d+)\)\$ are given\. Find the position vector of the midpoint of \$AB\$\./,
    solve: (q, m) => {
      const [a, b, c, d] = m.slice(1).map(Number);
      const x = (a + c) / 2, y = (b + d) / 2;
      const coef = (n, u) => (n === 0 ? "" : (n === 1 ? "" : n === -1 ? "-" : n) + u);
      const out = (coef(x, "\\hat{i}") + (y > 0 && x !== 0 ? "+" : "") + coef(y, "\\hat{j}")) || "0";
      return {
        answer: "$" + out + "$",
        text:
          "The midpoint has position vector $\\dfrac12(\\vec a+\\vec b)$, the average of the two position vectors.\n" +
          "$\\dfrac12\\left[(" + a + "+" + c + ")\\hat{i}+(" + b + "+" + d + ")\\hat{j}\\right]=" + out + "$.",
      };
    },
  },
  {
    name: "two perpendicular forces",
    match: /Two perpendicular forces of (\d+) N and (\d+) N act on a particle\. Find the magnitude of the resultant\./,
    solve: (q, m) => {
      const [a, b] = [+m[1], +m[2]];
      return {
        value: Math.hypot(a, b),
        text: "At right angles, the forces are the two shorter sides of a right triangle and the resultant is the hypotenuse.\n$R=\\sqrt{" + a + "^2+" + b + "^2}=\\sqrt{" + (a * a + b * b) + "}=" + Math.hypot(a, b) + "$ N. (Adding them, " + (a + b) + " N, is only right when they point the same way.)",
      };
    },
  },
  {
    name: "nature of roots",
    match: /^The roots of \$(.+)=0\$ are$/,
    solve: (q, m) => {
      const poly = m[1].replace(/\^\{2\}/g, "^2");
      let a = 0, b = 0, c = 0;
      for (const t of poly.matchAll(/([+-]?)(\d*)(x\^2|x)?/g)) {
        if (!t[0]) continue;
        const k = (t[1] === "-" ? -1 : 1) * (t[2] ? +t[2] : 1);
        if (t[3] === "x^2") a += k; else if (t[3] === "x") b += k; else if (t[2]) c += k;
      }
      if (!a) throw new Error("not a quadratic");
      const D = b * b - 4 * a * c;
      const sq = D >= 0 && isInt(Math.sqrt(D));
      const kind = D < 0 ? "complex (non-real) conjugates" : D === 0 ? "real and equal" : sq ? "rational and unequal" : "irrational and unequal";
      const why = D < 0 ? "$D<0$, so there is no real square root" : D === 0 ? "$D=0$, so both roots are $-\\dfrac{b}{2a}$" : sq ? "$D>0$ and a perfect square ($" + Math.sqrt(D) + "^2$), so the roots are different fractions" : "$D>0$ but not a perfect square, so $\\sqrt D$ is irrational";
      return {
        answer: kind,
        text:
          "The discriminant $D=b^2-4ac$ decides the nature of the roots. Here $a=" + a + "$, $b=" + b + "$, $c=" + c + "$.\n" +
          "$D=" + neg(b) + "^2-4(" + a + ")(" + c + ")=" + D + "$: " + why + ". The roots are " + kind + ".",
      };
    },
  },
  {
    name: "rectangle width",
    match: /The length of a rectangle exceeds its width by (\d+) cm and its area is (\d+) cm\$\^2\$\. Find the width\./,
    solve: (q, m) => {
      const [k, A] = [+m[1], +m[2]];
      const w = (-k + Math.sqrt(k * k + 4 * A)) / 2;
      return {
        value: w,
        text:
          "Let the width be $w$; the length is $w+" + k + "$, so $w(w+" + k + ")=" + A + "$, i.e. $w^2+" + k + "w-" + A + "=0$.\n" +
          "This factors as $(w-" + w + ")(w+" + (w + k) + ")=0$. A width is positive, so $w=" + w + "$ cm (check: $" + w + "\\times" + (w + k) + "=" + A + "$).",
      };
    },
  },
  {
    name: "age product",
    match: /The product of a boy's age now and his age (\d+) years later is (\d+)\. Find his present age\./,
    solve: (q, m) => {
      const [k, P] = [+m[1], +m[2]];
      const x = (-k + Math.sqrt(k * k + 4 * P)) / 2;
      return {
        value: x,
        text:
          "Let his age now be $x$: $x(x+" + k + ")=" + P + "$, so $x^2+" + k + "x-" + P + "=0$.\n" +
          "$(x-" + x + ")(x+" + (x + k) + ")=0$, and an age is positive, so $x=" + x + "$ years (check: $" + x + "\\times" + (x + k) + "=" + P + "$).",
      };
    },
  },
  {
    name: "stone returns to ground",
    match: /A stone thrown upward reaches height \$h=(\d+)t-(\d+)t\^2\$ metres after \$t\$ seconds\. At what time does it return to the ground\?/,
    solve: (q, m) => {
      const [u, g] = [+m[1], +m[2]];
      return {
        value: u / g,
        text:
          "On the ground $h=0$: $" + u + "t-" + g + "t^2=0$, so $t(" + u + "-" + g + "t)=0$.\n" +
          "$t=0$ is the moment of throwing; the other root, $t=\\dfrac{" + u + "}{" + g + "}=" + u / g + "$ s, is when it lands.",
      };
    },
  },
  {
    name: "quadratic formula",
    match: /Using the quadratic formula, the solutions of \$(\d*)x\^\{2\}([+-]\d+)x([+-]\d+)=0\$ are/,
    solve: (q, m, ans) => {
      const [a, b, c] = [m[1] ? +m[1] : 1, +m[2], +m[3]];
      const D = b * b - 4 * a * c;
      return {
        answer: q.options["ABCD".indexOf(q.answer)],
        check: () => {
          // both roots of the marked option must satisfy the equation
          const mm = ans.match(/^x=(?:\\dfrac\{)?(-?\d+)\\pm(\d*)\\sqrt\{(\d+)\}(?:\}\{(\d+)\})?$/);
          if (!mm) return false;
          const [p, r, n, d] = [+mm[1], mm[2] ? +mm[2] : 1, +mm[3], mm[4] ? +mm[4] : 1];
          return [1, -1].every((sg) => { const x = (p + sg * r * Math.sqrt(n)) / d; return Math.abs(a * x * x + b * x + c) < 1e-9; });
        },
        text:
          "$x=\\dfrac{-b\\pm\\sqrt{b^2-4ac}}{2a}$ with $a=" + a + "$, $b=" + b + "$, $c=" + c + "$: $b^2-4ac=" + b * b + "-4(" + a + ")(" + c + ")=" + D + "$.\n" +
          "$x=\\dfrac{" + -b + "\\pm\\sqrt{" + D + "}}{" + 2 * a + "}$" + (() => { let k = 1; for (let i = 2; i * i <= D; i++) if (D % (i * i) === 0) k = i; return k > 1 ? ", and $\\sqrt{" + D + "}=" + k + "\\sqrt{" + D / (k * k) + "}$" : ""; })() + ". Dividing through: $" + ans + "$.",
      };
    },
  },
  {
    name: "sum and product",
    match: /The sum of two positive numbers is (\d+) and their product is (\d+)\. Find the smaller number\./,
    solve: (q, m) => {
      const [S, P] = [+m[1], +m[2]];
      const r = Math.sqrt(S * S - 4 * P), lo = (S - r) / 2, hi = (S + r) / 2;
      return {
        value: lo,
        text:
          "Two numbers with sum $" + S + "$ and product $" + P + "$ are the roots of $x^2-" + S + "x+" + P + "=0$.\n" +
          "$(x-" + lo + ")(x-" + hi + ")=0$, so the numbers are $" + lo + "$ and $" + hi + "$; the smaller is $" + lo + "$.",
      };
    },
  },
  {
    name: "polygon diagonals",
    match: /Find the number of diagonals of a polygon with (\d+) sides\./,
    solve: (q, m) => {
      const n = +m[1];
      return {
        value: (n * (n - 3)) / 2,
        text:
          "Any 2 of the $" + n + "$ vertices give a line segment: $\\binom{" + n + "}{2}=" + (n * (n - 1)) / 2 + "$. Of these, $" + n + "$ are sides.\n" +
          "Diagonals $=" + (n * (n - 1)) / 2 + "-" + n + "=" + (n * (n - 3)) / 2 + "$ (the formula $\\dfrac{n(n-3)}{2}$).",
      };
    },
  },
  {
    name: "P(A or B)",
    match: /If \$P\(A\)=(\\dfrac\{\d+\}\{\d+\})\$, \$P\(B\)=(\\dfrac\{\d+\}\{\d+\})\$ and \$P\(A\\cap B\)=(\\dfrac\{\d+\}\{\d+\})\$, find \$P\(A\\cup B\)\$\./,
    solve: (q, m, ans, num) => {
      const [a, b, c] = [num(m[1]), num(m[2]), num(m[3])];
      return {
        value: a + b - c,
        text:
          "Addition rule: $P(A\\cup B)=P(A)+P(B)-P(A\\cap B)$ (the overlap is counted in both, so take it off once).\n" +
          "$" + m[1] + "+" + m[2] + "-" + m[3] + "=" + ans + "$.",
      };
    },
  },
  {
    name: "handshakes",
    match: /There are (\d+) people at a party and each shakes hands with every other person once\. How many handshakes occur\?/,
    solve: (q, m) => {
      const n = +m[1];
      return { value: (n * (n - 1)) / 2, text: "Each handshake is a choice of 2 people out of " + n + ", order not mattering.\n$\\binom{" + n + "}{2}=\\dfrac{" + n + "\\times" + (n - 1) + "}{2}=" + (n * (n - 1)) / 2 + "$." };
    },
  },
  {
    name: "circular seating",
    match: /In how many ways can (\d+) people be seated around a circular table\?/,
    solve: (q, m) => {
      const n = +m[1];
      let f = 1;
      for (let i = 2; i < n; i++) f *= i;
      return {
        value: f,
        text: "Around a table only the positions relative to each other matter, so fix one person's seat and arrange the rest.\nThe other $" + (n - 1) + "$ can be arranged in $(" + n + "-1)!=" + (n - 1) + "!=" + f + "$ ways.",
      };
    },
  },
  {
    name: "books on a shelf",
    match: /In how many ways can (\d+) different books be arranged on a shelf\?/,
    solve: (q, m) => {
      const n = +m[1];
      let f = 1;
      for (let i = 2; i <= n; i++) f *= i;
      return { value: f, text: "The first place has $" + n + "$ choices, the next $" + (n - 1) + "$, and so on down to 1.\n$" + n + "!=" + [...Array(n)].map((_, i) => n - i).join("\\times") + "=" + f + "$." };
    },
  },
  {
    name: "committee",
    match: /A committee of (\d+) men and (\d+) women is to be formed from (\d+) men and (\d+) women\. In how many ways can this be done\?/,
    solve: (q, m) => {
      const C = (n, r) => { let v = 1; for (let i = 0; i < r; i++) v = (v * (n - i)) / (i + 1); return v; };
      const [r1, r2, n1, n2] = m.slice(1).map(Number);
      const a = C(n1, r1), b = C(n2, r2);
      return {
        value: a * b,
        text: "Choose the men and the women separately, then multiply (each choice of men goes with each choice of women).\n$\\binom{" + n1 + "}{" + r1 + "}\\times\\binom{" + n2 + "}{" + r2 + "}=" + a + "\\times" + b + "=" + a * b + "$.",
      };
    },
  },
];
