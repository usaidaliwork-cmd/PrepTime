// Step-by-step solution templates for question families in the original bank that were
// generated from one pattern. Each template reads the numbers from the question text,
// recomputes the answer, and returns { text, answer }; gen.mjs only uses the text if the
// answer equals the option marked correct.
//
// Maths text uses $...$ (KaTeX); Physics text is plain Unicode.
const $ = (x) => `$${x}$`;
const neg = (n) => (n < 0 ? `(${n})` : `${n}`); // wrap negatives when substituted
const term = (c, v) => (c === 1 ? v : `${c}${v}`);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (p, q) => {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(p, q);
  [p, q] = [p / g, q / g];
  return q === 1 ? `${p}` : p < 0 ? `-\\dfrac{${-p}}{${q}}` : `\\dfrac{${p}}{${q}}`;
};

export const templates = [
  {
    name: "functions between finite sets",
    match: /How many functions can be defined from a set with (\d+) elements to a set with (\d+) elements/,
    solve: (q, m) => {
      const [n, k] = [+m[1], +m[2]];
      return {
        answer: $(k ** n),
        text:
          `A function sends each element of the first set to exactly one element of the second; different elements may share an image.\n` +
          `Each of the ${$(n)} elements has ${$(k)} choices, so there are ${$(`${k}^{${n}}=${k ** n}`)} functions.`,
      };
    },
  },
  {
    name: "one-to-one functions",
    match: /How many one-to-one functions can be defined from a set with (\d+) elements to a set with (\d+) elements/,
    solve: (q, m) => {
      const [n, k] = [+m[1], +m[2]];
      const f = [...Array(n)].map((_, i) => k - i);
      const p = f.reduce((a, b) => a * b, 1);
      return {
        answer: $(p),
        text:
          `One-to-one means no two elements may share an image.\n` +
          `The first element has ${$(k)} choices, the next ${$(k - 1)}, and so on: ${$(`${f.join("\\times")}=${p}`)} (this is ${$(`{}^{${k}}P_{${n}}`)}).`,
      };
    },
  },
  {
    name: "pens and notebooks (2x2 system)",
    match: /(\d+) pens and (\d+) notebooks cost Rs\. (\d+), while (\d+) pens and (\d+) notebooks cost Rs\. (\d+)\. Find the cost of a (pen|notebook)\./,
    solve: (q, m) => {
      const [a, b, e, c, d, f] = m.slice(1, 7).map(Number);
      const D = a * d - b * c, Dx = e * d - b * f, Dy = a * f - e * c;
      const x = Dx / D, y = Dy / D;
      const want = m[7] === "pen" ? x : y;
      return {
        answer: $(want),
        text:
          `The equations are ${$(`${term(a, "x")}+${term(b, "y")}=${e}`)} and ${$(`${term(c, "x")}+${term(d, "y")}=${f}`)}.\n` +
          `Cramer's rule: ${$(`D=${a}\\cdot${d}-${b}\\cdot${c}=${D}`)}, ${$(`D_x=${e}\\cdot${d}-${b}\\cdot${f}=${Dx}`)}, ${$(`D_y=${a}\\cdot${f}-${e}\\cdot${c}=${Dy}`)}.\n` +
          `So ${$(`x=\\dfrac{${Dx}}{${D}}=${frac(Dx, D)}`)} and ${$(`y=\\dfrac{${Dy}}{${D}}=${frac(Dy, D)}`)}: a ${m[7]} costs Rs. ${want}.`,
      };
    },
  },
  {
    name: "three newspapers (inclusion-exclusion)",
    match: /(\d+) people read newspaper \$A\$, (\d+) read \$B\$ and (\d+) read \$C\$\. Also (\d+) read both \$A\$ and \$B\$, (\d+) read both \$B\$ and \$C\$, (\d+) read both \$C\$ and \$A\$, and (\d+) read all three\. How many read at least one/,
    solve: (q, m) => {
      const [a, b, c, ab, bc, ca, abc] = m.slice(1).map(Number);
      const s1 = a + b + c, s2 = ab + bc + ca, n = s1 - s2 + abc;
      return {
        answer: $(n),
        text:
          `Use ${$(`n(A\\cup B\\cup C)=n(A)+n(B)+n(C)-n(A\\cap B)-n(B\\cap C)-n(C\\cap A)+n(A\\cap B\\cap C)`)}.\n` +
          `Adding the three sets counts each pair overlap twice, so subtract the overlaps; that removes the triple overlap completely, so add it back once.\n` +
          `${$(`${a}+${b}+${c}=${s1}`)}, ${$(`${ab}+${bc}+${ca}=${s2}`)}, so the answer is ${$(`${s1}-${s2}+${abc}=${n}`)}.`,
      };
    },
  },
  {
    name: "LP corner points",
    match: /corner points of a feasible region are ((?:\$\(\d+,\d+\)\$(?:, )?)+)\. Find the (minimum|maximum) value of \$Z=(\d+)x\+(\d+)y\$/,
    solve: (q, m) => {
      const pts = [...m[1].matchAll(/\((\d+),(\d+)\)/g)].map((p) => [+p[1], +p[2]]);
      const [p, r] = [+m[3], +m[4]];
      const zs = pts.map(([x, y]) => p * x + r * y);
      const best = m[2] === "minimum" ? Math.min(...zs) : Math.max(...zs);
      const at = pts[zs.indexOf(best)];
      const rows = pts.map(([x, y], i) => $(`(${x},${y}):\\ ${p}(${x})+${r}(${y})=${zs[i]}`)).join(", ");
      return {
        answer: $(best),
        text:
          `In linear programming the ${m[2]} of ${$(`Z`)} over the feasible region occurs at a corner point, so test each corner.\n` +
          `${rows}.\n` +
          `The ${m[2] === "minimum" ? "smallest" : "largest"} value is ${$(best)}, at ${$(`(${at[0]},${at[1]})`)}.`,
      };
    },
  },
  {
    name: "either-or production",
    match: /at most (\d+) units of product A or at most (\d+) units of product B per day \(not both\)\. If profit per unit is Rs\. (\d+) for A and Rs\. (\d+) for B/,
    solve: (q, m) => {
      const [na, nb, pa, pb] = m.slice(1).map(Number);
      const A = na * pa, B = nb * pb;
      return {
        answer: $(Math.max(A, B)),
        text:
          `Only one product can be made in a day, so compare the two choices.\n` +
          `All A: ${$(`${na}\\times${pa}=${A}`)}. All B: ${$(`${nb}\\times${pb}=${B}`)}.\n` +
          `The better choice gives Rs. ${Math.max(A, B)}.`,
      };
    },
  },
  {
    name: "chairs and tables objective",
    match: /profit of Rs\. (\d+) on each chair and Rs\. (\d+) on each table\. If it makes \$x\$ chairs and \$y\$ tables, the objective function/,
    solve: (q, m) => {
      const [c, t] = [+m[1], +m[2]];
      return {
        answer: $(`Z=${c}x+${t}y`),
        text:
          `Profit from ${$("x")} chairs at Rs. ${c} each is ${$(`${c}x`)}; profit from ${$("y")} tables at Rs. ${t} each is ${$(`${t}y`)}.\n` +
          `The total profit to maximise is the sum: ${$(`Z=${c}x+${t}y`)}. (Swapping the prices, or multiplying ${$("x")} and ${$("y")}, is wrong.)`,
      };
    },
  },
  {
    name: "given root, find k",
    match: /If \$x=(-?\d+)\$ is a root of \$x\^2\+kx([+-]\d+)=0\$, find \$k\$/,
    solve: (q, m) => {
      const [r, c] = [+m[1], +m[2]];
      const num = -(r * r + c);
      return {
        answer: $(frac(num, r)),
        text:
          `A root satisfies the equation, so put ${$(`x=${r}`)}: ${$(`${neg(r)}^2+${neg(r)}k${c < 0 ? c : "+" + c}=0`)}.\n` +
          `${$(`${r * r + c}${r < 0 ? "-" + -r : "+" + r}k=0`)}, so ${$(`k=\\dfrac{${num}}{${r}}=${frac(num, r)}`)}.`,
      };
    },
  },
  {
    name: "equal roots, k is the constant",
    match: /Find \$k\$ so that \$(\d*)x\^\{2\}\+(\d+)x\+k=0\$ has equal roots/,
    solve: (q, m) => {
      const [a, b] = [+(m[1] || 1), +m[2]];
      return {
        answer: $(frac(b * b, 4 * a)),
        text:
          `Equal roots need the discriminant to be zero: ${$(`b^2-4ac=0`)}.\n` +
          `${$(`${b}^2-4(${a})k=0`)} gives ${$(`${b * b}=${4 * a}k`)}, so ${$(`k=${frac(b * b, 4 * a)}`)}.`,
      };
    },
  },
  {
    name: "equal roots, k is the middle coefficient",
    match: /For what value\(s\) of \$k\$ does \$x\^2\+kx\+(\d+)=0\$ have equal roots/,
    solve: (q, m) => {
      const c = +m[1], k = Math.sqrt(4 * c);
      return {
        answer: $(`\\pm ${k}`),
        text:
          `Equal roots need the discriminant to be zero: ${$(`k^2-4(1)(${c})=0`)}.\n` +
          `${$(`k^2=${4 * c}`)}, so ${$(`k=\\pm ${k}`)} (both signs work, because ${$("k")} is squared).`,
      };
    },
  },
  {
    name: "sum of roots, find k",
    match: /If the sum of the roots of \$x\^2\+kx\+(\d+)=0\$ is \$(-?\d+)\$, find \$k\$/,
    solve: (q, m) => {
      const S = +m[2];
      return {
        answer: $(-S),
        text:
          `For ${$(`ax^2+bx+c=0`)} the sum of the roots is ${$(`-\\dfrac{b}{a}`)}. Here ${$("a=1")} and ${$("b=k")}, so the sum is ${$("-k")}.\n` +
          `${$(`-k=${S}`)}, so ${$(`k=${-S}`)}. (The constant term only affects the product of the roots.)`,
      };
    },
  },
  {
    name: "inradius / circumradius by Heron",
    match: /A triangle has sides (\d+) cm, (\d+) cm and (\d+) cm\. Find its (inradius \$r\$|circumradius \$R\$)/,
    solve: (q, m) => {
      const [a, b, c] = [+m[1], +m[2], +m[3]];
      const s = (a + b + c) / 2;
      const D = Math.sqrt(s * (s - a) * (s - b) * (s - c));
      if (!Number.isInteger(s) || !Number.isInteger(D)) throw new Error(`${q.id}: not a whole-number Heron triangle`);
      const heron = `${$(`s=\\dfrac{${a}+${b}+${c}}{2}=${s}`)}, and ${$(`\\Delta=\\sqrt{${s}\\cdot${s - a}\\cdot${s - b}\\cdot${s - c}}=\\sqrt{${s * (s - a) * (s - b) * (s - c)}}=${D}`)} cm².\n`;
      if (m[4].startsWith("in")) {
        const r = frac(D, s);
        return {
          answer: $(`${r}\\text{ cm}`),
          text: `First the semi-perimeter and area (Heron's formula): ` + heron + `Inradius ${$(`r=\\dfrac{\\Delta}{s}=\\dfrac{${D}}{${s}}=${r}`)} cm.`,
        };
      }
      const R = frac(a * b * c, 4 * D);
      return {
        answer: $(`${R}\\text{ cm}`),
        text:
          `First the semi-perimeter and area (Heron's formula): ` + heron +
          `Circumradius ${$(`R=\\dfrac{abc}{4\\Delta}=\\dfrac{${a}\\cdot${b}\\cdot${c}}{4\\cdot${D}}=\\dfrac{${a * b * c}}{${4 * D}}=${R}`)} cm.`,
      };
    },
  },
  {
    name: "scalar triple product",
    match: /scalar triple product \$\[\\vec a\\ \\vec b\\ \\vec c\]\$ for \$\\vec a=([^$]+)\$, \$\\vec b=([^$]+)\$, \$\\vec c=([^$]+)\$/,
    solve: (q, m) => {
      const parse = (s) => {
        const v = { i: 0, j: 0, k: 0 };
        for (const t of s.matchAll(/([+-]?)(\d*)\\hat\{([ijk])\}/g)) v[t[3]] = (t[1] === "-" ? -1 : 1) * (t[2] ? +t[2] : 1);
        return [v.i, v.j, v.k];
      };
      const [A, B, C] = [m[1], m[2], m[3]].map(parse);
      const c1 = B[1] * C[2] - B[2] * C[1], c2 = B[0] * C[2] - B[2] * C[0], c3 = B[0] * C[1] - B[1] * C[0];
      const val = A[0] * c1 - A[1] * c2 + A[2] * c3;
      const row = (v) => v.join("&");
      return {
        answer: $(val),
        text:
          `The triple product is the determinant of the components: ${$(`\\begin{vmatrix}${row(A)}\\\\${row(B)}\\\\${row(C)}\\end{vmatrix}`)}.\n` +
          `Expand along the first row: ${$(`${neg(A[0])}(${c1})-${neg(A[1])}(${c2})+${neg(A[2])}(${c3})`)}.\n` +
          `${$(`=${A[0] * c1}${-A[1] * c2 < 0 ? "" : "+"}${-A[1] * c2}${A[2] * c3 < 0 ? "" : "+"}${A[2] * c3}=${val}`)}.`,
      };
    },
  },
];
export { frac, neg, term };
import { mediumTemplates } from "./templates-medium.mjs";
templates.push(...mediumTemplates);
import { algebraTemplates } from "./templates-algebra.mjs";
templates.push(...algebraTemplates);
import { matrixTemplates } from "./templates-matrix.mjs";
templates.push(...matrixTemplates);
import { calcTemplates } from "./templates-calc.mjs";
templates.push(...calcTemplates);
import { fnTemplates } from "./templates-fn.mjs";
templates.push(...fnTemplates);

// Numeric value of a LaTeX option such as $\dfrac{49\pi}{8}\text{ cm}^2$, $2\sqrt{26}$ or
// $120^\circ$; null for anything that is not a plain number.
export function num(s) {
  let t = s
    .replace(/^\$|\$$/g, "")
    .replace(/\\text\{[^}]*\}(\^\{?\d\}?)?/g, "")
    .replace(/\^\\circ/g, "")
    .replace(/\\left|\\right|\\,|\\ |\s/g, "");
  for (let i = 0; i < 10; i++) {
    t = t
      .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))")
      .replace(/\\sqrt\{([^{}]*)\}/g, "S($1)")
      .replace(/\\dfrac12/g, "(1/2)");
  }
  t = t.replace(/\\sqrt(\d)/g, "S($1)").replace(/\\pi/g, "P").replace(/\^\{([^{}]*)\}/g, "**($1)").replace(/\^(\d)/g, "**$1");
  if (/[^\d.+\-*/()SP]/.test(t)) return null;
  t = t.replace(/([\d)P])(?=[(SP])/g, "$1*").replace(/P(?=[\d(])/g, "P*");
  try {
    const v = Function("S", "P", `return (${t});`)(Math.sqrt, Math.PI);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
