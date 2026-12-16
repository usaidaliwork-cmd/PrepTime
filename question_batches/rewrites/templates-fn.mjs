// Medium Maths families: functions, absolute values, derivatives, lines, binomial
// expansions. Same contract as templates-medium.mjs.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (p, q) => {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(p, q) || 1;
  [p, q] = [p / g, q / g];
  return q === 1 ? `${p}` : p < 0 ? `-\\dfrac{${-p}}{${q}}` : `\\dfrac{${p}}{${q}}`;
};
const neg = (n) => (n < 0 ? `(${n})` : `${n}`);
const sgn = (n) => (n < 0 ? `-${-n}` : `+${n}`);
// Coefficients {power: coef} of a polynomial in v, written like -x^{3}+6x^{2}+x-4.
const poly = (str, v = "x") => {
  const c = {};
  const re = new RegExp(`([+-]?)(\\d*)(${v}(?:\\^\\{?(\\d+)\\}?)?)?`, "g");
  for (const t of str.replace(/\s/g, "").matchAll(re)) {
    if (!t[0] || (!t[2] && !t[3])) continue;
    const k = (t[1] === "-" ? -1 : 1) * (t[2] ? +t[2] : 1);
    const p = t[3] ? (t[4] ? +t[4] : 1) : 0;
    c[p] = (c[p] ?? 0) + k;
  }
  return c;
};
const evalPoly = (c, x) => Object.entries(c).reduce((s, [p, k]) => s + k * x ** +p, 0);
const deriv = (c) => {
  const d = {};
  for (const [p, k] of Object.entries(c)) if (+p > 0) d[+p - 1] = (d[+p - 1] ?? 0) + k * +p;
  return d;
};
// Polynomial as the bank writes it: 27x^{3}+54x^{2}+36x+8, -30x+2, x^{4}-4x^{3}...
const show = (c, v = "x") => {
  const ts = Object.entries(c).filter(([, k]) => k !== 0).sort((a, b) => b[0] - a[0]);
  if (!ts.length) return "0";
  return ts
    .map(([p, k], i) => {
      const s = k < 0 ? "-" : i ? "+" : "";
      const a = Math.abs(k);
      if (+p === 0) return s + a;
      return s + (a === 1 ? "" : a) + v + (+p > 1 ? `^{${p}}` : "");
    })
    .join("");
};
const showPlain = (c, v = "x") => show(c, v).replace(/\^\{(\d+)\}/g, "^$1");
const lin = (s) => poly(s); // linear expressions use the same reader
const fn = (s) => {
  const js = s.replace(/\^\{(\d+)\}/g, "**$1").replace(/(\d)x/g, "$1*x").replace(/\\dfrac\{([^}]*)\}\{([^}]*)\}/g, "(($1)/($2))");
  return Function("x", `return ${js.replace(/(^|[^*\d)])-x\*\*/g, "$1-1*x**")};`);
};

export const fnTemplates = [
  {
    name: "|x - a| = b",
    match: /^Solve \$\|x([+-]\d+)\|=(\d+)\$\.$/,
    solve: (q, m) => {
      const [a, b] = [-+m[1], +m[2]];
      return { answer: `$x=${a - b}\\text{ or }x=${a + b}$`, text: `$|x${m[1]}|=${b}$ means $x$ is at distance $${b}$ from $${a}$: $x${m[1]}=${b}$ or $x${m[1]}=-${b}$.\nSo $x=${a + b}$ or $x=${a - b}$.` };
    },
  },
  {
    name: "|x - a| > b",
    match: /^Solve \$\|x([+-]\d+)\|>(\d+)\$\.$/,
    solve: (q, m) => {
      const [a, b] = [-+m[1], +m[2]];
      return { answer: `$x<${a - b}\\text{ or }x>${a + b}$`, text: `$|x${m[1]}|>${b}$ means the distance from $x$ to $${a}$ is more than $${b}$: $x${m[1]}>${b}$ or $x${m[1]}<-${b}$.\nSo $x>${a + b}$ or $x<${a - b}$.` };
    },
  },
  {
    name: "|x - a| < b",
    match: /^Solve \$\|x([+-]\d+)\|<(\d+)\$\.$/,
    solve: (q, m) => {
      const [a, b] = [-+m[1], +m[2]];
      return { answer: `$${a - b}<x<${a + b}$`, text: `$|x${m[1]}|<${b}$ means $-${b}<x${m[1]}<${b}$ (within $${b}$ of $${a}$).\nAdd $${a}$ throughout: $${a - b}<x<${a + b}$.` };
    },
  },
  {
    name: "inverse of a linear function",
    match: /Find the inverse of the function \$f\(x\)=(\d*)x([+-]\d+)\$\./,
    solve: (q, m) => {
      const [a, b] = [m[1] ? +m[1] : 1, +m[2]];
      const top = `x${sgn(-b)}`;
      return { answer: `$f^{-1}(x)=\\dfrac{${top}}{${a}}$`, text: `Write $y=${a}x${m[2]}$ and solve for $x$: $${a}x=y${sgn(-b)}$, so $x=\\dfrac{y${sgn(-b)}}{${a}}$.\nSwap the letters: $f^{-1}(x)=\\dfrac{${top}}{${a}}$. (Check: $f\\left(\\dfrac{${top}}{${a}}\\right)=x${sgn(-b)}${m[2]}=x$.)` };
    },
  },
  {
    name: "composition at a number",
    match: /If \$f\(x\)=([^$]+)\$ and \$g\(x\)=([^$]+)\$, find \$(?:\((f|g)\\circ (f|g)\)\((-?\d+)\)|(f|g)\((f|g)\((-?\d+)\)\))\$\./,
    solve: (q, m) => {
      const F = { f: fn(m[1]), g: fn(m[2]) }, S = { f: m[1], g: m[2] };
      const outer = m[3] ?? m[6], inner = m[4] ?? m[7], v = +(m[5] ?? m[8]);
      const i = F[inner](v), o = F[outer](i);
      return {
        value: o,
        text: `Work from the inside: first $${inner}(${v})$, then $${outer}$ of that result.\n$${inner}(${v})=${S[inner].replace(/x/g, `(${v})`)}=${i}$, and $${outer}(${i})=${S[outer].replace(/x/g, `(${i})`)}=${o}$.`,
      };
    },
  },
  {
    name: "composition of linear functions",
    match: /If \$f\(x\)=([^$]+)\$ and \$g\(x\)=([^$]+)\$, find \$\((f|g)\\circ (f|g)\)\(x\)\$\./,
    solve: (q, m) => {
      const P = { f: lin(m[1]), g: lin(m[2]) }, S = { f: m[1], g: m[2] };
      const [o, i] = [m[3], m[4]];
      if (Object.keys(P.f).some((p) => +p > 1) || Object.keys(P.g).some((p) => +p > 1)) throw new Error("not linear");
      const a = P[o][1] ?? 0, b = P[o][0] ?? 0, c = P[i][1] ?? 0, d = P[i][0] ?? 0;
      const res = show({ 1: a * c, 0: a * d + b });
      return {
        answer: `$${res}$`,
        text: `$(${o}\\circ ${i})(x)=${o}(${i}(x))$: replace $x$ in $${o}$ by $${i}(x)=${S[i]}$.\n$${o}(${S[i]})=${S[o].replace(/x/g, `(${S[i]})`)}=${res}$.`,
      };
    },
  },
  {
    name: "Fahrenheit to Celsius",
    match: /The Fahrenheit temperature is given by \$F=\\dfrac95C\+32\$\. Find \$C\$ when \$F=(\d+)\$\./,
    solve: (q, m) => {
      const F = +m[1];
      return { value: ((F - 32) * 5) / 9, text: `Rearrange: $F-32=\\dfrac95C$, so $C=\\dfrac59(F-32)$.\n$C=\\dfrac59(${F}-32)=\\dfrac59\\times${F - 32}=${frac((F - 32) * 5, 9)}$.` };
    },
  },
  {
    name: "Celsius to Fahrenheit",
    match: /The Fahrenheit temperature is given by \$F=\\dfrac95C\+32\$\. Find \$F\$ when \$C=(\d+)\$\./,
    solve: (q, m) => {
      const C = +m[1];
      return { value: (9 * C) / 5 + 32, text: `Substitute $C=${C}$: $F=\\dfrac95(${C})+32$.\n$\\dfrac95\\times${C}=${frac(9 * C, 5)}$, so $F=${frac(9 * C, 5)}+32=${frac(9 * C + 160, 5)}$.` };
    },
  },
  {
    name: "range of 1/x + c",
    match: /Find the range of \$f\(x\)=\\dfrac\{1\}\{x\}([+-]\d+)\$\./,
    solve: (q, m) => ({ answer: `$\\mathbb{R}\\setminus\\{${+m[1]}\\}$`, text: `$\\dfrac1x$ takes every real value except $0$ (it is never zero).\nSo $\\dfrac1x${m[1]}$ takes every value except $${+m[1]}$: range $=\\mathbb{R}\\setminus\\{${+m[1]}\\}$.` }),
  },
  {
    name: "range of x^2 + c",
    match: /Find the range of \$f\(x\)=x\^2([+-]\d+)\$\./,
    solve: (q, m) => ({ answer: `$[${+m[1]},\\infty)$`, text: `$x^2\\ge0$, equal to $0$ at $x=0$ and as large as we like otherwise.\nSo $x^2${m[1]}\\ge${+m[1]}$: range $=[${+m[1]},\\infty)$.` }),
  },
  {
    name: "derivative of sin kx / cos kx",
    match: /Find \$\\dfrac\{d\}\{dx\}\\left\(\\(sin|cos)\\,(\d+)x\\right\)\$\./,
    solve: (q, m) => {
      const k = +m[2];
      const ans = m[1] === "sin" ? `${k}\\cos ${k}x` : `-${k}\\sin ${k}x`;
      return { answer: `$${ans}$`, text: `Chain rule: $\\dfrac{d}{dx}\\${m[1]}(kx)=${m[1] === "sin" ? "k\\cos(kx)" : "-k\\sin(kx)"}$, the factor $k$ coming from the derivative of $kx$.\nWith $k=${k}$: $${ans}$.` };
    },
  },
  {
    name: "derivative of e^{kx}",
    match: /Find \$\\dfrac\{d\}\{dx\}\\left\(e\^\{(-?\d*)x\}\\right\)\$\./,
    solve: (q, m) => {
      const k = m[1] === "" ? 1 : m[1] === "-" ? -1 : +m[1];
      const ans = `${k === 1 ? "" : k === -1 ? "-" : k}e^{${m[1]}x}`;
      return { answer: `$${ans}$`, text: `$\\dfrac{d}{dx}e^{u}=e^{u}\\dfrac{du}{dx}$. Here $u=${m[1]}x$, so $\\dfrac{du}{dx}=${k}$.\nThe derivative is $${ans}$.` };
    },
  },
  {
    name: "derivative of a^x",
    match: /Find \$\\dfrac\{d\}\{dx\}\\left\((\d+)\^\{x\}\\right\)\$\./,
    solve: (q, m) => ({ answer: `$${m[1]}^{x}\\ln ${m[1]}$`, text: `Write $${m[1]}^x=e^{x\\ln ${m[1]}}$; its derivative is $e^{x\\ln ${m[1]}}\\cdot\\ln ${m[1]}$.\nSo $\\dfrac{d}{dx}${m[1]}^{x}=${m[1]}^{x}\\ln ${m[1]}$.` }),
  },
  {
    name: "number of critical points",
    match: /How many critical points does the function \$y=([^$]+)\$ have\?/,
    solve: (q, m) => {
      const c = poly(m[1]);
      const d = deriv(c);
      const deg = Math.max(0, ...Object.keys(d).filter((p) => d[p]).map(Number));
      let n, why;
      if (!Object.values(d).some((k) => k) || (deg === 0)) {
        n = 0;
        why = `$y'=${show(d)}$ is a non-zero constant, so it is never $0$`;
      } else if (deg === 1) {
        n = 1;
        why = `$y'=${show(d)}=0$ has exactly one solution`;
      } else {
        const [A, B, C] = [d[2] ?? 0, d[1] ?? 0, d[0] ?? 0];
        const D = B * B - 4 * A * C;
        n = D > 0 ? 2 : D === 0 ? 1 : 0;
        why = `$y'=${show(d)}=0$ is a quadratic with discriminant $${D}$, so it has ${n === 2 ? "two real solutions" : n === 1 ? "one (repeated) solution" : "no real solutions"}`;
      }
      return { value: n, text: `Critical points are where $y'=0$.\n${why}: ${n} critical point${n === 1 ? "" : "s"}.` };
    },
  },
  {
    name: "critical points of a cubic",
    match: /Find the critical points of \$f\(x\)=([^$]+)\$\./,
    solve: (q, m) => {
      const d = deriv(poly(m[1]));
      const [A, B, C] = [d[2] ?? 0, d[1] ?? 0, d[0] ?? 0];
      const r = Math.sqrt(B * B - 4 * A * C);
      const [x1, x2] = [(-B - r) / (2 * A), (-B + r) / (2 * A)].sort((a, b) => a - b);
      return { answer: `$x=${x1},\\ x=${x2}$`, text: `Set $f'(x)=${show(d)}=0$, i.e. $${show({ 2: 1, 1: B / A, 0: C / A })}=0$.\nThis factors as $(x${sgn(-x1)})(x${sgn(-x2)})=0$, so $x=${x1}$ or $x=${x2}$.`.replace("x+0", "x").replace("x-0", "x") };
    },
  },
  {
    name: "increasing/decreasing quadratic",
    match: /For what values of \$x\$ is \$f\(x\)=x\^2([+-]\d+)x([+-]\d+)\$ (increasing|decreasing)\?/,
    solve: (q, m) => {
      const b = +m[1], v = -b / 2;
      const inc = m[3] === "increasing";
      return { answer: `$x${inc ? ">" : "<"}${frac(-b, 2)}$`, text: `$f'(x)=2x${m[1]}$. The function is ${m[3]} where $f'(x)${inc ? ">" : "<"}0$.\n$2x${m[1]}${inc ? ">" : "<"}0$ gives $x${inc ? ">" : "<"}${frac(-b, 2)}$.` };
    },
  },
  {
    name: "second derivative",
    match: /Find \$\\dfrac\{d\^2y\}\{dx\^2\}\$ if \$y=([^$]+)\$\./,
    solve: (q, m) => {
      const c = poly(m[1]), d1 = deriv(c), d2 = deriv(d1);
      return { answer: `$${show(d2)}$`, text: `Differentiate term by term (power rule) twice.\n$y'=${show(d1)}$, then $y''=${show(d2)}$.` };
    },
  },
  {
    name: "velocity/acceleration from displacement",
    match: /A particle moves along a line with displacement \$s=([^$]+)\$ metres\. Find its (velocity|acceleration) at \$t=(\d+)\$ s\./,
    solve: (q, m) => {
      const c = poly(m[1], "t"), v = deriv(c), a = deriv(v), t = +m[3];
      const acc = m[2] === "acceleration";
      const f = acc ? a : v;
      return {
        value: evalPoly(f, t),
        text: `Velocity $v=\\dfrac{ds}{dt}=${show(v, "t")}$${acc ? `, and acceleration $a=\\dfrac{dv}{dt}=${show(a, "t")}$` : ""}.\nAt $t=${t}$: $${acc ? "a" : "v"}=${show(f, "t").replace(/t/g, `(${t})`)}=${evalPoly(f, t)}$ m/s${acc ? "$^2$" : ""}.`,
      };
    },
  },
  {
    name: "slope of the tangent",
    match: /Find the slope of the tangent to \$y=([^$]+)\$ at \$x=(-?\d+)\$\./,
    solve: (q, m) => {
      const d = deriv(poly(m[1])), x = +m[2];
      return { value: evalPoly(d, x), text: `The slope of the tangent is the derivative: $y'=${show(d)}$.\nAt $x=${x}$: $y'(${x})=${evalPoly(d, x)}$.` };
    },
  },
  {
    name: "equation of the tangent",
    match: /Find the equation of the tangent to \$y=([^$]+)\$ at \$x=(-?\d+)\$\./,
    solve: (q, m) => {
      const c = poly(m[1]), d = deriv(c), x = +m[2];
      const k = evalPoly(d, x), y0 = evalPoly(c, x), b = y0 - k * x;
      const line = `y=${show({ 1: k, 0: b })}`;
      return { answer: `$${line}$`, text: `Point: $y(${x})=${y0}$. Slope: $y'=${show(d)}$, so $y'(${x})=${k}$.\nTangent: $y-${neg(y0)}=${k}(x-${neg(x)})$, which simplifies to $${line}$.` };
    },
  },
  {
    name: "product rule x^n(x+k)",
    match: /If \$y=x\^\{(\d+)\}\(x\+(\d+)\)\$, find \$\\dfrac\{dy\}\{dx\}\$ at \$x=(-?\d+)\$\./,
    solve: (q, m) => {
      const [n, k, x] = [+m[1], +m[2], +m[3]];
      const v = n * x ** (n - 1) * (x + k) + x ** n;
      return { value: v, text: `Product rule: $y'=${n}x^{${n - 1}}(x+${k})+x^{${n}}\\cdot1$.\nAt $x=${x}$: $${n}(${x})^{${n - 1}}(${x + k})+(${x})^{${n}}=${n * x ** (n - 1) * (x + k)}+${x ** n}=${v}$.` };
    },
  },
  {
    name: "marginal cost C'(x)",
    match: /The cost of producing \$x\$ items is \$C\(x\)=(\d+)x\^3\+(\d+)x\$\. Find the marginal cost \$C'\(x\)\$ when \$x=(\d+)\$\./,
    solve: (q, m) => {
      const [a, b, x] = m.slice(1).map(Number);
      return { value: 3 * a * x * x + b, text: `Marginal cost is the derivative: $C'(x)=${3 * a}x^2+${b}$.\nAt $x=${x}$: $${3 * a}(${x * x})+${b}=${3 * a * x * x}+${b}=${3 * a * x * x + b}$.` };
    },
  },
  {
    name: "limit (x^n - a^n)/(x - a)",
    match: /Evaluate \$\\displaystyle\\lim_\{x\\to(\d+)\}\\dfrac\{x\^(\d)-(\d+)\}\{x-\1\}\$\./,
    solve: (q, m) => {
      const [a, n, c] = [+m[1], +m[2], +m[3]];
      if (a ** n !== c) throw new Error("not a^n");
      return { value: n * a ** (n - 1), text: `Putting $x=${a}$ gives $\\dfrac00$. Use $\\lim_{x\\to a}\\dfrac{x^n-a^n}{x-a}=na^{n-1}$ (it is the derivative of $x^n$ at $a$).\n$${n}\\times${a}^{${n - 1}}=${n * a ** (n - 1)}$.` };
    },
  },
  {
    name: "rate of change of circle area",
    match: /The radius of a circle increases\. Find the rate of change of its area \$A\$ with respect to the radius when \$r=(\d+)\$ cm/,
    solve: (q, m) => {
      const r = +m[1];
      return { answer: `$${2 * r}\\pi$`, text: `$A=\\pi r^2$, so $\\dfrac{dA}{dr}=2\\pi r$.\nAt $r=${r}$: $2\\pi(${r})=${2 * r}\\pi$ cm$^2$ per cm.` };
    },
  },
  {
    name: "rate of change of sphere volume",
    match: /Find the rate of change of the volume of a sphere with respect to its radius when \$r=(\d+)\$ cm/,
    solve: (q, m) => {
      const r = +m[1];
      return { value: 4 * Math.PI * r * r, text: `$V=\\dfrac43\\pi r^3$, so $\\dfrac{dV}{dr}=4\\pi r^2$ (the surface area).\nAt $r=${r}$: $4\\pi(${r * r})=${4 * r * r}\\pi$ cm$^3$ per cm.` };
    },
  },
  {
    name: "using a summation result",
    match: /Using the result \$(.+?)\$, find the value for \$n=(\d+)\$\./,
    solve: (q, m) => {
      const n = +m[2];
      const rhs = m[1].split("=").pop();
      const js = rhs.replace(/\\left|\\right/g, "").replace(/\\dfrac\{(.+?)\}\{(\d+)\}/g, "(($1)/($2))").replace(/\[/g, "(").replace(/\]/g, ")").replace(/\^(\d)/g, "**$1").replace(/(\d)n/g, "$1*n").replace(/\)\(/g, ")*(").replace(/n\(/g, "n*(");
      const v = Function("n", `return ${js};`)(n);
      return { value: v, text: `The formula gives the sum directly; substitute $n=${n}$ into $${rhs}$.\n$${rhs.replace(/(\d)n/g, `$1(${n})`).replace(/n/g, `${n}`)}=${v}$.` };
    },
  },
  {
    name: "number of subsets",
    match: /The number of ways of choosing a subset of any size from (\d+) distinct objects/,
    solve: (q, m) => {
      const n = +m[1];
      return { value: 2 ** n, text: `Each of the ${n} objects is either in the subset or not: $2$ choices each, so $2^{${n}}$ subsets in all.\nCounting by size instead gives $\\binom{${n}}{0}+\\cdots+\\binom{${n}}{${n}}$, so this sum is $2^{${n}}=${2 ** n}$.` };
    },
  },
  {
    name: "binomial expansion",
    match: /^Expand \$\((\d*)x([+-]\d+)\)\^\{(\d+)\}\$\.$/,
    solve: (q, m) => {
      const [a, b, n] = [m[1] ? +m[1] : 1, +m[2], +m[3]];
      const C = (k) => { let v = 1; for (let i = 0; i < k; i++) v = (v * (n - i)) / (i + 1); return v; };
      const c = {};
      const terms = [];
      for (let k = 0; k <= n; k++) {
        c[n - k] = C(k) * a ** (n - k) * b ** k;
        terms.push(`${C(k)}(${a === 1 ? "x" : a + "x"})^{${n - k}}(${b})^{${k}}`);
      }
      return { answer: `$${show(c)}$`, text: `Binomial theorem: $(A+B)^{${n}}=\\sum_{k=0}^{${n}}\\binom{${n}}{k}A^{${n}-k}B^k$, with $A=${a === 1 ? "" : a}x$, $B=${b}$ and coefficients ${[...Array(n + 1)].map((_, k) => C(k)).join(", ")}.\n$${terms.join("+")}=${show(c)}$.` };
    },
  },
  {
    name: "relation between two lines",
    match: /^The lines \$([^$]+)=0\$ and \$([^$]+)=0\$ are$/,
    solve: (q, m) => {
      const rd = (s) => {
        const c = { x: 0, y: 0, k: 0 };
        for (const t of s.matchAll(/([+-]?)(\d*)([xy]?)/g)) {
          if (!t[0]) continue;
          const v = (t[1] === "-" ? -1 : 1) * (t[2] ? +t[2] : 1);
          if (t[3]) c[t[3]] += v; else if (t[2]) c.k += v;
        }
        return c;
      };
      const [L1, L2] = [rd(m[1]), rd(m[2])];
      const cross = L1.x * L2.y - L1.y * L2.x, dot = L1.x * L2.x + L1.y * L2.y;
      const same = cross === 0 && L1.x * L2.k - L1.k * L2.x === 0 && L1.y * L2.k - L1.k * L2.y === 0;
      const kind = same ? "coincident" : cross === 0 ? "parallel" : dot === 0 ? "perpendicular" : "neither parallel nor perpendicular";
      const slope = (L) => (L.y === 0 ? "\\text{undefined (vertical)}" : frac(-L.x, L.y));
      return {
        answer: kind,
        text:
          `A line $ax+by+c=0$ has slope $-\\dfrac{a}{b}$. Slopes: $m_1=${slope(L1)}$, $m_2=${slope(L2)}$.\n` +
          (kind === "parallel" ? `The slopes are equal (and the lines are not the same), so they are parallel.` : kind === "coincident" ? `One equation is a multiple of the other, so they are the same line.` : kind === "perpendicular" ? `$a_1a_2+b_1b_2=${L1.x}(${L2.x})+${neg(L1.y)}(${L2.y})=0$ (i.e. $m_1m_2=-1$), so they are perpendicular.` : `The slopes differ and $a_1a_2+b_1b_2=${dot}\\ne0$, so they are neither parallel nor perpendicular.`),
      };
    },
  },
  {
    name: "circle from centre and radius",
    match: /Find the equation of the circle with centre \$\((-?\d+),(-?\d+)\)\$ and radius \$(\d+)\$\./,
    solve: (q, m) => {
      const [h, k, r] = m.slice(1).map(Number);
      const D = -2 * h, E = -2 * k, F = h * h + k * k - r * r;
      const parts = (D ? (D < 0 ? "" : "+") + D + "x" : "") + (E ? (E < 0 ? "" : "+") + E + "y" : "") + (F ? (F < 0 ? "" : "+") + F : "");
      return { answer: `$x^2+y^2${parts}=0$`, text: `Centre-radius form: $(x${sgn(-h)})^2+(y${sgn(-k)})^2=${r}^2$.\nExpand: $x^2${sgn(D)}x+${h * h}+y^2${sgn(E)}y+${k * k}=${r * r}$, so $x^2+y^2${parts}=0$.` };
    },
  },
  {
    name: "slope through two points",
    match: /Find the slope of the line through \$\((-?\d+),(-?\d+)\)\$ and \$\((-?\d+),(-?\d+)\)\$\./,
    solve: (q, m) => {
      const [x1, y1, x2, y2] = m.slice(1).map(Number);
      return { value: (y2 - y1) / (x2 - x1), text: `$m=\\dfrac{y_2-y_1}{x_2-x_1}$ (rise over run).\n$m=\\dfrac{${y2}-${neg(y1)}}{${x2}-${neg(x1)}}=\\dfrac{${y2 - y1}}{${x2 - x1}}=${frac(y2 - y1, x2 - x1)}$.` };
    },
  },
  {
    name: "centre from a diameter",
    match: /The end points of a diameter of a circle are \$\((-?\d+),(-?\d+)\)\$ and \$\((-?\d+),(-?\d+)\)\$\. Find its centre\./,
    solve: (q, m) => {
      const [a, b, c, d] = m.slice(1).map(Number);
      return { answer: `$(${frac(a + c, 2)},${frac(b + d, 2)})$`, text: `The centre is the midpoint of any diameter.\n$\\left(\\dfrac{${a}+${neg(c)}}{2},\\dfrac{${b}+${neg(d)}}{2}\\right)=(${frac(a + c, 2)},${frac(b + d, 2)})$.` };
    },
  },
  {
    name: "radius from a diameter",
    match: /The end points of a diameter of a circle are \$\((-?\d+),(-?\d+)\)\$ and \$\((-?\d+),(-?\d+)\)\$\. Find its radius\./,
    solve: (q, m) => {
      const [a, b, c, d] = m.slice(1).map(Number);
      const s = (c - a) ** 2 + (d - b) ** 2;
      return { value: Math.sqrt(s) / 2, text: `Diameter length $=\\sqrt{(${c}-${neg(a)})^2+(${d}-${neg(b)})^2}=\\sqrt{${s}}$.\nThe radius is half of it: $\\dfrac12\\sqrt{${s}}=${Math.sqrt(s) / 2}$.` };
    },
  },
  {
    name: "distance from a point to a line",
    match: /Find the distance of the point \$\((-?\d+),(-?\d+)\)\$ from the line \$(-?\d*)x([+-]\d*)y([+-]\d+)=0\$\./,
    solve: (q, m) => {
      const c = (s) => (s === "" || s === "+" ? 1 : s === "-" ? -1 : +s);
      const [x0, y0, a, b, k] = [+m[1], +m[2], c(m[3]), c(m[4]), +m[5]];
      const top = Math.abs(a * x0 + b * y0 + k), bot = Math.sqrt(a * a + b * b);
      return { value: top / bot, text: `$d=\\dfrac{|ax_0+by_0+c|}{\\sqrt{a^2+b^2}}$ with $a=${a}$, $b=${b}$, $c=${k}$.\nTop: $|${a}(${x0})+${neg(b)}(${y0})${sgn(k)}|=${top}$. Bottom: $\\sqrt{${a * a}+${b * b}}=${bot}$. So $d=${frac(top, bot)}$.` };
    },
  },
  {
    name: "collinear points",
    match: /If the points \$\((-?\d+),(-?\d+)\)\$, \$\((-?\d+),(-?\d+)\)\$ and \$\((-?\d+),k\)\$ are collinear, find \$k\$\./,
    solve: (q, m) => {
      const [x1, y1, x2, y2, x3] = m.slice(1).map(Number);
      const s = (y2 - y1) / (x2 - x1), k = y1 + s * (x3 - x1);
      return { value: k, text: `Collinear points lie on one line, so the slopes must agree. Slope of the first two: $\\dfrac{${y2}-${neg(y1)}}{${x2}-${neg(x1)}}=${frac(y2 - y1, x2 - x1)}$.\nThen $\\dfrac{k-${neg(y1)}}{${x3}-${neg(x1)}}=${frac(y2 - y1, x2 - x1)}$ gives $k-${neg(y1)}=${frac(y2 - y1, x2 - x1)}\\times${neg(x3 - x1)}=${k - y1}$, so $k=${k}$.` };
    },
  },
];
