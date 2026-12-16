// Medium Maths families: simple integrals and function questions.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (p, q) => {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(p, q) || 1;
  [p, q] = [p / g, q / g];
  return q === 1 ? `${p}` : p < 0 ? `-\\dfrac{${-p}}{${q}}` : `\\dfrac{${p}}{${q}}`;
};
const neg = (n) => (n < 0 ? `(${n})` : `${n}`);

export const calcTemplates = [
  {
    name: "velocity from constant acceleration",
    match: /A particle starts from rest with constant acceleration (\d+) m\/s\$\^2\$\. Find its velocity after (\d+) seconds\./,
    solve: (q, m) => {
      const [a, t] = [+m[1], +m[2]];
      return { value: a * t, text: `Velocity is the integral of acceleration: $v=\\int ${a}\\,dt=${a}t+C$. Starting from rest, $v=0$ at $t=0$, so $C=0$.\nAt $t=${t}$: $v=${a}\\times${t}=${a * t}$ m/s.` };
    },
  },
  {
    name: "distance from v = kt",
    match: /A particle moves with velocity \$v=(\d+)t\$ m\/s\. Find the distance travelled in the first (\d+) seconds\./,
    solve: (q, m) => {
      const [k, T] = [+m[1], +m[2]];
      return { value: (k * T * T) / 2, text: `Distance is the integral of velocity (here $v\\ge0$): $s=\\int_0^{${T}}${k}t\\,dt=\\left[${frac(k, 2)}t^2\\right]_0^{${T}}$.\n$s=${frac(k, 2)}\\times${T * T}=${(k * T * T) / 2}$ m.` };
    },
  },
  {
    name: "total cost from marginal cost",
    match: /The marginal cost of producing \$x\$ items is \$MC=(\d+)x\+(\d+)\$ rupees\. Find the total variable cost of producing the first (\d+) items\./,
    solve: (q, m) => {
      const [a, b, n] = [+m[1], +m[2], +m[3]];
      const v = (a * n * n) / 2 + b * n;
      return { value: v, text: `Total variable cost is the integral of marginal cost: $\\int_0^{${n}}(${a}x+${b})\\,dx=\\left[${frac(a, 2)}x^2+${b}x\\right]_0^{${n}}$.\n$=${frac(a, 2)}(${n * n})+${b}(${n})=${(a * n * n) / 2}+${b * n}=${v}$ rupees.` };
    },
  },
  {
    name: "area under x^n",
    match: /Find the area bounded by \$y=x\^\{(\d+)\}\$, the \$x\$-axis and the line \$x=(\d+)\$\./,
    solve: (q, m) => {
      const [n, b] = [+m[1], +m[2]];
      return { value: b ** (n + 1) / (n + 1), text: `The curve is above the $x$-axis for $x>0$, so the area is $\\displaystyle\\int_0^{${b}}x^{${n}}\\,dx=\\left[\\dfrac{x^{${n + 1}}}{${n + 1}}\\right]_0^{${b}}$.\n$=\\dfrac{${b}^{${n + 1}}}{${n + 1}}=\\dfrac{${b ** (n + 1)}}{${n + 1}}=${frac(b ** (n + 1), n + 1)}$ square units.` };
    },
  },
  {
    name: "constant multiple of an integral",
    match: /If \$\\displaystyle\\int_\{(-?\d+)\}\^\{(-?\d+)\}f\(x\)dx=(-?\d+)\$, find \$\\displaystyle\\int_\{\1\}\^\{\2\}(\d+)f\(x\)dx\$\./,
    solve: (q, m) => ({ value: +m[3] * +m[4], text: `A constant factor can be taken outside an integral: $\\int ${m[4]}f(x)\\,dx=${m[4]}\\int f(x)\\,dx$ over the same limits.\nSo the answer is $${m[4]}\\times${m[3]}=${+m[3] * +m[4]}$.` }),
  },
  {
    name: "integral of 1/x",
    match: /Evaluate \$\\displaystyle\\int_1\^\{(\d+)\}\\dfrac\{dx\}\{x\}\$\./,
    solve: (q, m) => ({ answer: `$\\ln ${m[1]}$`, text: `The antiderivative of $\\dfrac1x$ is $\\ln x$ (for $x>0$).\n$[\\ln x]_1^{${m[1]}}=\\ln ${m[1]}-\\ln1=\\ln ${m[1]}-0=\\ln ${m[1]}$.` }),
  },
  {
    name: "integral of x^n from 0",
    match: /Evaluate \$\\displaystyle\\int_0\^\{(\d+)\}x(?:\^\{(\d+)\})?\\,dx\$\./,
    solve: (q, m) => {
      const [b, n] = [+m[1], m[2] ? +m[2] : 1];
      return { value: b ** (n + 1) / (n + 1), text: `Power rule: $\\int x^{${n}}\\,dx=\\dfrac{x^{${n + 1}}}{${n + 1}}$.\n$\\left[\\dfrac{x^{${n + 1}}}{${n + 1}}\\right]_0^{${b}}=\\dfrac{${b ** (n + 1)}}{${n + 1}}-0=${frac(b ** (n + 1), n + 1)}$.` };
    },
  },
  {
    name: "integral of a polynomial in brackets",
    match: /Evaluate \$\\displaystyle\\int_\{(-?\d+)\}\^\{(-?\d+)\}\((\d*)x(?:\^\{(\d+)\})?([+-]\d+)?\)\\,dx\$\./,
    solve: (q, m) => {
      const [a, b] = [+m[1], +m[2]];
      const k = m[3] ? +m[3] : 1, n = m[4] ? +m[4] : 1, c = m[5] ? +m[5] : 0;
      const F = (x) => (k * x ** (n + 1)) / (n + 1) + c * x;
      const coef = frac(k, n + 1);
      const lin = c ? (c > 0 ? "+" : "-") + (Math.abs(c) === 1 ? "" : Math.abs(c)) + "x" : "";
      const anti = `${coef === "1" ? "" : coef}x^{${n + 1}}${lin}`;
      const fb = F(b), fa = F(a);
      if (!Number.isInteger(fb * 6) || !Number.isInteger(fa * 6)) throw new Error("awkward values");
      return {
        value: fb - fa,
        text: `Antiderivative: $F(x)=${anti}$ (raise each power by one and divide by the new power).\n$F(${b})-F(${a})=${frac(Math.round(fb * 6), 6)}-${neg(fa)}=${frac(Math.round((fb - fa) * 6), 6)}$.`,
      };
    },
  },
  {
    name: "range of |x| + c",
    match: /Find the range of \$f\(x\)=\|x\|([+-]\d+)\$\./,
    solve: (q, m) => ({ answer: `$[${+m[1]},\\infty)$`, text: `$|x|\\ge0$, with $|x|=0$ at $x=0$, and $|x|$ can be as large as we like.\nSo $|x|${m[1]}$ takes every value from $${+m[1]}$ upward: range $=[${+m[1]},\\infty)$.` }),
  },
  {
    name: "range of sqrt(x) + c",
    match: /Find the range of \$f\(x\)=\\sqrt\{x\}\+(\d+)\$\./,
    solve: (q, m) => ({ answer: `$[${m[1]},\\infty)$`, text: `$\\sqrt x$ is defined for $x\\ge0$ and takes every value from $0$ upward.\nAdding $${m[1]}$: the range is $[${m[1]},\\infty)$.` }),
  },
  {
    name: "range of a line",
    match: /Find the range of \$f\(x\)=(-?\d+)x([+-]\d+)\$\./,
    solve: (q, m) => ({ answer: "$\\mathbb{R}$", text: `$f(x)=${m[1]}x${m[2]}$ is a straight line with non-zero slope, so it is not bounded above or below.\nAny value $y$ is reached at $x=\\dfrac{y-(${m[2]})}{${m[1]}}$: the range is $\\mathbb{R}$.` }),
  },
  {
    name: "horizontal asymptote",
    match: /Find the horizontal asymptote of \$y=\\dfrac\{(\d+)\}\{x([+-]\d+)\}([+-]\d+)\$\./,
    solve: (q, m) => ({ answer: `$y=${+m[3]}$`, text: `As $x\\to\\pm\\infty$, the fraction $\\dfrac{${m[1]}}{x${m[2]}}\\to0$.\nSo $y\\to${+m[3]}$, and the horizontal asymptote is $y=${+m[3]}$.` }),
  },
  {
    name: "vertical asymptote",
    match: /Find the vertical asymptote of \$y=\\dfrac\{(\d+)\}\{x([+-]\d+)\}([+-]\d+)\$\./,
    solve: (q, m) => ({ answer: `$x=${-+m[2]}$`, text: `A vertical asymptote is where the denominator is zero (and the top is not): $x${m[2]}=0$.\nSo $x=${-+m[2]}$; near it, $y$ grows without limit.` }),
  },
  {
    name: "square area at time t",
    match: /The side of a square at time \$t\$ is \$s=t\+(\d+)\$ cm\. Find the area of the square at \$t=(\d+)\$\./,
    solve: (q, m) => {
      const s = +m[1] + +m[2];
      return { value: s * s, text: `At $t=${m[2]}$ the side is $s=${m[2]}+${m[1]}=${s}$ cm.\nArea $A=s^2=${s}^2=${s * s}$ cm$^2$.` };
    },
  },
  {
    name: "linear cost",
    match: /The cost of producing \$x\$ items is \$C\(x\)=(\d+)\+(\d+)x\$ rupees\. Find the cost of producing (\d+) items\./,
    solve: (q, m) => {
      const [F, v, n] = m.slice(1).map(Number);
      return { value: F + v * n, text: `The cost is a fixed part, Rs. ${F}, plus Rs. ${v} for each item.\n$C(${n})=${F}+${v}\\times${n}=${F}+${v * n}=${F + v * n}$ rupees.` };
    },
  },
  {
    name: "taxi fare",
    match: /A taxi charges a fixed fare of Rs\. (\d+) plus Rs\. (\d+) per kilometre\. What is the fare for a (\d+) km trip\?/,
    solve: (q, m) => {
      const [F, r, d] = m.slice(1).map(Number);
      return { value: F + r * d, text: `Fare $=$ fixed part $+$ rate $\\times$ distance.\n$${F}+${r}\\times${d}=${F}+${r * d}=${F + r * d}$ rupees.` };
    },
  },
  {
    name: "taxi distance",
    match: /A taxi charges a fixed fare of Rs\. (\d+) plus Rs\. (\d+) per kilometre\. A passenger paid Rs\. (\d+)\. How many kilometres did he travel\?/,
    solve: (q, m) => {
      const [F, r, P] = m.slice(1).map(Number);
      return { value: (P - F) / r, text: `Let the distance be $x$ km: $${F}+${r}x=${P}$.\n$${r}x=${P - F}$, so $x=\\dfrac{${P - F}}{${r}}=${(P - F) / r}$ km.` };
    },
  },
  {
    name: "y-intercept of a quadratic",
    match: /Find the \$y\$-intercept of the graph of \$y=(\d*)x\^\{2\}([+-]\d+)x([+-]\d+)\$\./,
    solve: (q, m) => ({ value: +m[3], text: `The $y$-intercept is where the graph meets the $y$-axis, i.e. where $x=0$.\nAt $x=0$ the $x^2$ and $x$ terms vanish, leaving $y=${+m[3]}$.` }),
  },
  {
    name: "axis of symmetry",
    match: /Find the equation of the axis of symmetry of \$y=(\d*)x\^\{2\}([+-]\d+)x([+-]\d+)\$\./,
    solve: (q, m) => {
      const [a, b] = [m[1] ? +m[1] : 1, +m[2]];
      return { answer: `$x=${frac(-b, 2 * a)}$`, text: `The parabola $y=ax^2+bx+c$ is symmetric about the vertical line through its vertex, $x=-\\dfrac{b}{2a}$.\n$x=-\\dfrac{${b}}{2(${a})}=${frac(-b, 2 * a)}$.` };
    },
  },
];
