// More medium Maths families: polynomials, variation, averages, counting, logic.
// Same contract as templates-medium.mjs.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (p, q) => {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(p, q) || 1;
  [p, q] = [p / g, q / g];
  return q === 1 ? `${p}` : p < 0 ? `-\\dfrac{${-p}}{${q}}` : `\\dfrac{${p}}{${q}}`;
};
const neg = (n) => (n < 0 ? `(${n})` : `${n}`);
// Coefficients {power: coef} of a polynomial written like -x^{3}+6x^{2}+x-4.
const poly = (str) => {
  const c = {};
  for (const t of str.replace(/\s/g, "").matchAll(/([+-]?)(\d*)(x(?:\^\{?(\d+)\}?)?)?/g)) {
    if (!t[0] || (!t[2] && !t[3])) continue;
    const k = (t[1] === "-" ? -1 : 1) * (t[2] ? +t[2] : 1);
    const p = t[3] ? (t[4] ? +t[4] : 1) : 0;
    c[p] = (c[p] ?? 0) + k;
  }
  return c;
};
const evalPoly = (c, x) => Object.entries(c).reduce((s, [p, k]) => s + k * x ** +p, 0);
const showSub = (c, x) =>
  Object.entries(c)
    .sort((a, b) => b[0] - a[0])
    .map(([p, k], i) => {
      const sign = k < 0 ? "-" : i ? "+" : "";
      const ak = Math.abs(k);
      if (+p === 0) return sign + ak;
      return sign + (ak === 1 ? "" : ak) + "(" + x + ")" + (+p > 1 ? "^" + p : "");
    })
    .join("");
const fact = (n) => {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
};
const choose = (n, r) => {
  let v = 1;
  for (let i = 0; i < r; i++) v = (v * (n - i)) / (i + 1);
  return v;
};
const marked = (q) => q.options["ABCD".indexOf(q.answer)];

export const algebraTemplates = [
  {
    name: "remainder theorem",
    match: /Find the remainder when \$(.+?)\$ is divided by \$x([+-]\d+)\$\./,
    solve: (q, m) => {
      const c = poly(m[1]), a = -+m[2];
      const r = evalPoly(c, a);
      return {
        value: r,
        text:
          `Remainder theorem: dividing $f(x)$ by $x${m[2]}$ leaves remainder $f(${a})$ (the value that makes $x${m[2]}=0$).\n` +
          `$f(${a})=${showSub(c, a)}=${r}$.`,
      };
    },
  },
  {
    name: "factor theorem, find k",
    match: /If \$x([+-]\d+)\$ is a factor of \$(.+?)\+k\$, find \$k\$\./,
    solve: (q, m) => {
      const c = poly(m[2]), a = -+m[1];
      const v = evalPoly(c, a);
      return {
        value: -v,
        text: `Factor theorem: $x${m[1]}$ is a factor exactly when $f(${a})=0$.\n$f(${a})=${showSub(c, a)}+k=${v}+k=0$, so $k=${-v}$.`,
      };
    },
  },
  {
    name: "sum/product of cubic roots",
    match: /Find the (sum|product) of the roots of \$(.+?)=0\$\./,
    solve: (q, m) => {
      const c = poly(m[2]);
      const [a, b, d] = [c[3], c[2] ?? 0, c[0] ?? 0];
      if (!a) throw new Error("not a cubic");
      const sum = m[1] === "sum";
      return {
        value: sum ? -b / a : -d / a,
        text:
          `For $ax^3+bx^2+cx+d=0$ the roots have sum $-\\dfrac{b}{a}$ and product $-\\dfrac{d}{a}$. Here $a=${a}$, $b=${b}$, $d=${d}$.\n` +
          (sum ? `Sum $=-\\dfrac{${b}}{${a}}=${frac(-b, a)}$.` : `Product $=-\\dfrac{${d}}{${a}}=${frac(-d, a)}$.`),
      };
    },
  },
  {
    name: "number of complex roots",
    match: /How many roots \(counting multiplicity\) does a polynomial of degree (\d+) have over the complex numbers\?/,
    solve: (q, m) => ({
      value: +m[1],
      text: `The fundamental theorem of algebra: a polynomial of degree $n$ has exactly $n$ roots over the complex numbers, counting repeated roots by their multiplicity.\nSo degree $${m[1]}$ gives $${m[1]}$ roots.`,
    }),
  },
  {
    name: "direct variation",
    match: /If \$y\$ varies directly as \$x\$ and \$y=(\d+)\$ when \$x=(\d+)\$, find \$y\$ when \$x=(\d+)\$\./,
    solve: (q, m) => {
      const [y, x, x2] = m.slice(1).map(Number);
      return { value: (y / x) * x2, text: `Direct variation: $y=kx$. From $${y}=k(${x})$, $k=${frac(y, x)}$.\nSo when $x=${x2}$, $y=${frac(y, x)}\\times${x2}=${(y / x) * x2}$.` };
    },
  },
  {
    name: "inverse variation",
    match: /If \$y\$ varies inversely as \$x\$ and \$y=(\d+)\$ when \$x=(\d+)\$, find \$y\$ when \$x=(\d+)\$\./,
    solve: (q, m) => {
      const [y, x, x2] = m.slice(1).map(Number);
      return { value: (y * x) / x2, text: `Inverse variation: $xy=k$ stays constant, and $k=${x}\\times${y}=${x * y}$.\nSo when $x=${x2}$, $y=\\dfrac{${x * y}}{${x2}}=${frac(x * y, x2)}$.` };
    },
  },
  {
    name: "ratio and sum",
    match: /Two numbers are in the ratio \$(\d+):(\d+)\$ and their sum is (\d+)\. Find the larger number\./,
    solve: (q, m) => {
      const [a, b, S] = m.slice(1).map(Number);
      const k = S / (a + b);
      return { value: Math.max(a, b) * k, text: `Write the numbers as $${a}k$ and $${b}k$: $${a + b}k=${S}$, so $k=${frac(S, a + b)}$.\nThe larger is $${Math.max(a, b)}k=${Math.max(a, b) * k}$ (the smaller is $${Math.min(a, b) * k}$).` };
    },
  },
  {
    name: "new average",
    match: /The average of (\d+) numbers is (\d+)\. When a new number (\d+) is included, find the new average\./,
    solve: (q, m) => {
      const [n, A, x] = m.slice(1).map(Number);
      return { value: (n * A + x) / (n + 1), text: `The total of the ${n} numbers is $${n}\\times${A}=${n * A}$; with the new one it is $${n * A + x}$.\nThere are now ${n + 1} numbers: new average $=\\dfrac{${n * A + x}}{${n + 1}}=${frac(n * A + x, n + 1)}$.` };
    },
  },
  {
    name: "price increase",
    match: /The price of an item is increased by (\d+)%\. If the original price was Rs\. (\d+), find the new price\./,
    solve: (q, m) => {
      const [p, P] = [+m[1], +m[2]];
      return { value: (P * (100 + p)) / 100, text: `An increase of ${p}% adds $\\dfrac{${p}}{100}\\times${P}=${(P * p) / 100}$ rupees.\nNew price $=${P}+${(P * p) / 100}=${(P * (100 + p)) / 100}$ (the same as $${P}\\times${frac(100 + p, 100)}$).` };
    },
  },
  {
    name: "mixture cost",
    match: /A mixture contains (\d+) parts of a liquid costing Rs\. (\d+) per litre and (\d+) parts of another costing Rs\. (\d+) per litre\. Find the cost per litre of the mixture\./,
    solve: (q, m) => {
      const [a, p, b, r] = m.slice(1).map(Number);
      return { value: (a * p + b * r) / (a + b), text: `The cost per litre is a weighted average: total cost of all the parts divided by the number of parts.\n$\\dfrac{${a}\\times${p}+${b}\\times${r}}{${a}+${b}}=\\dfrac{${a * p + b * r}}{${a + b}}=${frac(a * p + b * r, a + b)}$ rupees.` };
    },
  },
  {
    name: "team chosen",
    match: /In how many ways can a team of (\d+) players be chosen from (\d+) players\?/,
    solve: (q, m) => {
      const [r, n] = [+m[1], +m[2]];
      return { value: choose(n, r), text: `Choosing a team: order does not matter, so use combinations.\n$\\binom{${n}}{${r}}=\\dfrac{${n}!}{${r}!\\,${n - r}!}=${choose(n, r)}$.` };
    },
  },
  {
    name: "probability of not",
    match: /If the probability that an event occurs is \$(\\dfrac\{\d+\}\{\d+\})\$, find the probability that it does not occur\./,
    solve: (q, m, ans, num) => ({ value: 1 - num(m[1]), text: `An event either happens or not, so the two probabilities add to 1: $P(\\bar A)=1-P(A)$.\n$1-${m[1]}=${ans}$.` }),
  },
  {
    name: "independent events",
    match: /Two independent events \$A\$ and \$B\$ have \$P\(A\)=(\\dfrac\{\d+\}\{\d+\})\$ and \$P\(B\)=(\\dfrac\{\d+\}\{\d+\})\$\. Find \$P\(A\\cap B\)\$\./,
    solve: (q, m, ans, num) => ({ value: num(m[1]) * num(m[2]), text: `For independent events the probability that both happen is the product: $P(A\\cap B)=P(A)\\,P(B)$.\n$${m[1]}\\times${m[2]}=${ans}$.` }),
  },
  {
    name: "ball from a bag",
    match: /A bag contains (\d+) red and (\d+) blue balls\. One ball is drawn at random\. Find the probability that it is (red|blue)\./,
    solve: (q, m) => {
      const [r, b] = [+m[1], +m[2]];
      const k = m[3] === "red" ? r : b;
      return { value: k / (r + b), text: `There are $${r}+${b}=${r + b}$ balls, each equally likely, and $${k}$ of them are ${m[3]}.\n$P=\\dfrac{${k}}{${r + b}}=${frac(k, r + b)}$.` };
    },
  },
  {
    name: "digits without repetition",
    match: /How many (\d+)-digit numbers can be formed from the digits \$1\$ to \$(\d+)\$ without repetition\?/,
    solve: (q, m) => {
      const [r, n] = [+m[1], +m[2]];
      const f = [...Array(r)].map((_, i) => n - i);
      const v = f.reduce((a, b) => a * b, 1);
      return { value: v, text: `Fill the places one at a time; a digit once used is not available again.\n$${f.join("\\times")}=${v}$ (this is ${"$"}{}^{${n}}P_{${r}}$).` };
    },
  },
  {
    name: "codes with repetition",
    match: /How many (\d+)-digit codes can be formed using the digits \$1\$ to \$(\d+)\$ if repetition is allowed\?/,
    solve: (q, m) => {
      const [r, n] = [+m[1], +m[2]];
      return { value: n ** r, text: `With repetition allowed, each of the ${r} places can be any of the ${n} digits.\n$${Array(r).fill(n).join("\\times")}=${n}^{${r}}=${n ** r}$.` };
    },
  },
  {
    name: "arrangements of a word",
    match: /In how many ways can the letters of the word ([A-Z]+) be arranged\?/,
    solve: (q, m) => {
      const w = m[1];
      const cnt = {};
      for (const ch of w) cnt[ch] = (cnt[ch] ?? 0) + 1;
      const rep = Object.entries(cnt).filter(([, k]) => k > 1);
      const den = rep.reduce((d, [, k]) => d * fact(k), 1);
      return {
        value: fact(w.length) / den,
        text:
          `${w} has ${w.length} letters` + (rep.length ? `, with ${rep.map(([ch, k]) => `${ch} appearing ${k} times`).join(" and ")}` : ", all different") + ".\n" +
          (rep.length
            ? `Swapping identical letters gives the same word, so divide: $\\dfrac{${w.length}!}{${rep.map(([, k]) => k + "!").join("\\,")}}=\\dfrac{${fact(w.length)}}{${den}}=${fact(w.length) / den}$.`
            : `$${w.length}!=${[...Array(w.length)].map((_, i) => w.length - i).join("\\times")}=${fact(w.length)}$.`),
      };
    },
  },
  {
    name: "last in a chain of comparisons",
    match: /^([A-Z][a-z]+) is (taller|older|faster) than ([A-Z][a-z]+), and \3 is \2 than ([A-Z][a-z]+)\. Who is the (shortest|youngest|slowest)\?$/,
    solve: (q, m) => ({
      answer: m[4],
      text: `Chain the two facts: ${m[1]} is ${m[2]} than ${m[3]}, who is ${m[2]} than ${m[4]}, so the order is ${m[1]} > ${m[3]} > ${m[4]}.\nThe one at the end of the chain, ${m[4]}, is the ${m[5]}.`,
    }),
  },
  {
    name: "converse",
    match: /^The converse of the statement "If (.+), then (.+)\." is$/,
    solve: (q, m) => {
      const o = marked(q);
      return {
        answer: o,
        check: () => /^"If /.test(o) && !/not the case/.test(o),
        text: `The converse of "if $p$, then $q$" swaps the two parts: "if $q$, then $p$". (Negating both parts gives the inverse; swapping and negating gives the contrapositive.)\nHere $p$ is "${m[1]}" and $q$ is "${m[2]}", so the converse is ${o}`,
      };
    },
  },
  {
    name: "inverse",
    match: /^The inverse of the statement "If (.+), then (.+)\." is$/,
    solve: (q, m) => {
      const o = marked(q);
      return {
        answer: o,
        check: () => o.startsWith(`"If it is not the case that ${m[1]}`),
        text: `The inverse of "if $p$, then $q$" negates both parts without swapping them: "if not $p$, then not $q$".\nHere $p$ is "${m[1]}" and $q$ is "${m[2]}", so the inverse is ${o}`,
      };
    },
  },
];
