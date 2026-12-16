// Medium Maths families: determinants, Cramer, matrix products, sets of students,
// complex numbers. Same contract as templates-medium.mjs.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (p, q) => {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(p, q) || 1;
  [p, q] = [p / g, q / g];
  return q === 1 ? `${p}` : p < 0 ? `-\\dfrac{${-p}}{${q}}` : `\\dfrac{${p}}{${q}}`;
};
const neg = (n) => (n < 0 ? `(${n})` : `${n}`);
// a + bi with a = ap/q, b = bp/q, written the way the bank writes options.
const cx = (ap, bp, q = 1) => {
  const re = ap === 0 ? "" : frac(ap, q);
  if (bp === 0) return re || "0";
  let im = frac(Math.abs(bp), q);
  im = im === "1" ? "i" : im + "i";
  return re + (bp < 0 ? "-" : re ? "+" : "") + im;
};
const ipow = (n) => ["1", "i", "-1", "-i"][n % 4];
const mat = (s) => s.split("\\\\").map((r) => r.split("&").map(Number));
const pm = (M) => `\\begin{pmatrix}${M.map((r) => r.join("&")).join("\\\\")}\\end{pmatrix}`;

export const matrixTemplates = [
  {
    name: "Cramer's rule",
    match: /Solve for \$(x|y)\$ using Cramer's rule: \$(-?\d*)x([+-]\d*)y=(-?\d+)\$, \$(-?\d*)x([+-]\d*)y=(-?\d+)\$\./,
    solve: (q, m) => {
      const c = (s) => (s === "" || s === "+" ? 1 : s === "-" ? -1 : +s);
      const [a, b, e, cc, d, f] = [c(m[2]), c(m[3]), +m[4], c(m[5]), c(m[6]), +m[7]];
      const D = a * d - b * cc, Dx = e * d - b * f, Dy = a * f - e * cc;
      const want = m[1] === "x" ? Dx / D : Dy / D;
      return {
        value: want,
        text:
          `$D=\\begin{vmatrix}${a}&${b}\\\\${cc}&${d}\\end{vmatrix}=${neg(a)}(${d})-(${b})(${cc})=${D}$.\n` +
          (m[1] === "x"
            ? `$D_x=\\begin{vmatrix}${e}&${b}\\\\${f}&${d}\\end{vmatrix}=${neg(e)}(${d})-(${b})(${f})=${Dx}$, so $x=\\dfrac{D_x}{D}=\\dfrac{${Dx}}{${D}}=${frac(Dx, D)}$.`
            : `$D_y=\\begin{vmatrix}${a}&${e}\\\\${cc}&${f}\\end{vmatrix}=${neg(a)}(${f})-(${e})(${cc})=${Dy}$, so $y=\\dfrac{D_y}{D}=\\dfrac{${Dy}}{${D}}=${frac(Dy, D)}$.`),
      };
    },
  },
  {
    name: "|kA|",
    match: /If \$A\$ is a \$(\d)\\times\1\$ matrix with \$\|A\|=(-?\d+)\$, find \$\|(-?\d+)A\|\$\./,
    solve: (q, m) => {
      const [n, d, k] = [+m[1], +m[2], +m[3]];
      return { value: k ** n * d, text: `Multiplying an $n\\times n$ matrix by $k$ multiplies each of its $n$ rows by $k$, so $|kA|=k^n|A|$.\n$|${k}A|=${neg(k)}^{${n}}(${d})=${k ** n}\\times${neg(d)}=${k ** n * d}$.` };
    },
  },
  {
    name: "|AB|",
    match: /If \$\|A\|=(-?\d+)\$ and \$\|B\|=(-?\d+)\$ for \$\d\\times\d\$ matrices, find \$\|AB\|\$\./,
    solve: (q, m) => ({ value: +m[1] * +m[2], text: `The determinant of a product is the product of the determinants: $|AB|=|A|\\,|B|$.\n$|AB|=${m[1]}\\times${neg(+m[2])}=${+m[1] * +m[2]}$.` }),
  },
  {
    name: "|A^-1|",
    match: /If \$A\$ is invertible with \$\|A\|=(-?\d+)\$, find \$\|A\^\{-1\}\|\$\./,
    solve: (q, m) => ({ value: 1 / +m[1], text: `$AA^{-1}=I$, so $|A|\\,|A^{-1}|=|I|=1$.\n$|A^{-1}|=\\dfrac{1}{|A|}=${frac(1, +m[1])}$.` }),
  },
  {
    name: "|A^T|",
    match: /If \$\|A\|=(-?\d+)\$, find \$\|A\^T\|\$\./,
    solve: (q, m) => ({ value: +m[1], text: `Transposing swaps rows and columns, and a determinant can be expanded along a row or a column with the same result.\nSo $|A^T|=|A|=${m[1]}$.` }),
  },
  {
    name: "|adj A|",
    match: /If \$A\$ is a \$(\d)\\times\1\$ matrix with \$\|A\|=(-?\d+)\$, find \$\|\\text\{adj\}A\|\$\./,
    solve: (q, m) => {
      const [n, d] = [+m[1], +m[2]];
      return { value: d ** (n - 1), text: `From $A(\\text{adj}A)=|A|I$, taking determinants gives $|A|\\,|\\text{adj}A|=|A|^n$, so $|\\text{adj}A|=|A|^{n-1}$.\nWith $n=${n}$: $|\\text{adj}A|=${neg(d)}^{${n - 1}}=${d ** (n - 1)}$.` };
    },
  },
  {
    name: "entry of a matrix product",
    match: /If \$A=\\begin\{pmatrix\}(.+?)\\end\{pmatrix\}\$ and \$B=\\begin\{pmatrix\}(.+?)\\end\{pmatrix\}\$, find the entry in row (\d), column (\d) of \$AB\$\./,
    solve: (q, m) => {
      const [A, B, r, c] = [mat(m[1]), mat(m[2]), +m[3] - 1, +m[4] - 1];
      const row = A[r], col = B.map((x) => x[c]);
      const p = row.map((x, i) => x * col[i]);
      const v = p.reduce((a, b) => a + b, 0);
      return {
        value: v,
        text: `The entry in row ${r + 1}, column ${c + 1} of $AB$ is row ${r + 1} of $A$ times column ${c + 1} of $B$, term by term, added.\n$${row.map((x, i) => `${neg(x)}(${col[i]})`).join("+")}=${p.map(neg).join("+")}=${v}$.`,
      };
    },
  },
  {
    name: "2x2 matrix product",
    match: /^If \$A=\\begin\{pmatrix\}(-?\d+&-?\d+\\\\-?\d+&-?\d+)\\end\{pmatrix\}\$ and \$B=\\begin\{pmatrix\}(-?\d+&-?\d+\\\\-?\d+&-?\d+)\\end\{pmatrix\}\$, find \$AB\$\.$/,
    solve: (q, m) => {
      const [A, B] = [mat(m[1]), mat(m[2])];
      const P = [0, 1].map((i) => [0, 1].map((j) => A[i][0] * B[0][j] + A[i][1] * B[1][j]));
      const e = (i, j) => `${neg(A[i][0])}(${B[0][j]})+${neg(A[i][1])}(${B[1][j]})=${P[i][j]}`;
      return {
        answer: `$${pm(P)}$`,
        text: `Each entry is a row of $A$ times a column of $B$.\nRow 1: $${e(0, 0)}$, $${e(0, 1)}$. Row 2: $${e(1, 0)}$, $${e(1, 1)}$.\nSo $AB=${pm(P)}$.`,
      };
    },
  },
  {
    name: "two-set survey",
    match: /In a group of (\d+) students, (\d+) like ([A-Za-z]+), (\d+) like ([A-Za-z]+) and (\d+) like both\. How many students like (neither \3 nor \5|at least one of the two|only \3)\?/,
    solve: (q, m) => {
      const [N, a, b, ab] = [+m[1], +m[2], +m[4], +m[6]];
      const u = a + b - ab;
      if (m[7].startsWith("only"))
        return { value: a - ab, text: `Of the ${a} who like ${m[3]}, ${ab} also like ${m[5]}.\nOnly ${m[3]}: $n(A)-n(A\\cap B)=${a}-${ab}=${a - ab}$.` };
      const s1 = `Those who like at least one: $n(A\\cup B)=n(A)+n(B)-n(A\\cap B)=${a}+${b}-${ab}=${u}$ (the ${ab} who like both were counted twice).`;
      if (m[7].startsWith("at least")) return { value: u, text: s1 + `\nSo $${u}$ students like at least one.` };
      return { value: N - u, text: s1 + `\nThe rest like neither: $${N}-${u}=${N - u}$.` };
    },
  },
  {
    name: "binary operation value",
    match: /A binary operation \$\*\$ is defined on the real numbers by \$a\*b=(.+?)\$\. Find \$(-?\d+)\*(-?\d+)\$\./,
    solve: (q, m) => {
      const [a, b] = [+m[2], +m[3]];
      const expr = m[1].replace(/ab/g, `(${a})(${b})`).replace(/a/g, `(${a})`).replace(/b/g, `(${b})`);
      const v = Function(`return ${expr.replace(/\)\(/g, ")*(").replace(/(\d)\(/g, "$1*(")};`)();
      return { value: v, text: `A binary operation is a rule for combining two numbers: put $a=${a}$ and $b=${b}$ into $a*b=${m[1]}$.\n$${a}*${b}=${expr}=${v}$.` };
    },
  },
  {
    name: "multiplicative inverse",
    match: /Find the multiplicative inverse of \$(-?\d*)([+-]\d*)i\$\./,
    solve: (q, m) => {
      const c = (s) => (s === "" || s === "+" ? 1 : s === "-" ? -1 : +s);
      const [a, b] = [c(m[1]), c(m[2])];
      const n = a * a + b * b;
      return {
        answer: `$${cx(a, -b, n)}$`,
        text: `Multiply top and bottom by the conjugate: $\\dfrac{1}{z}=\\dfrac{\\bar z}{z\\bar z}=\\dfrac{\\bar z}{|z|^2}$.\n$|z|^2=${neg(a)}^2+${neg(b)}^2=${n}$ and $\\bar z=${cx(a, -b)}$, so $z^{-1}=\\dfrac{${cx(a, -b)}}{${n}}=${cx(a, -b, n)}$.`,
      };
    },
  },
  {
    name: "square of a complex number",
    match: /^Find \$\((-?\d*)([+-]\d*)i\)\^2\$\.$/,
    solve: (q, m) => {
      const c = (s) => (s === "" || s === "+" ? 1 : s === "-" ? -1 : +s);
      const [a, b] = [c(m[1]), c(m[2])];
      return {
        answer: `$${cx(a * a - b * b, 2 * a * b)}$`,
        text: `$(a+bi)^2=a^2+2abi+b^2i^2=(a^2-b^2)+2abi$, using $i^2=-1$. Here $a=${a}$, $b=${b}$.\nReal part $${neg(a)}^2-${neg(b)}^2=${a * a - b * b}$, imaginary part $2(${a})(${b})=${2 * a * b}$: the result is $${cx(a * a - b * b, 2 * a * b)}$.`,
      };
    },
  },
  {
    name: "real/imaginary part of a square",
    match: /Find the (real|imaginary) part of \$\((-?\d*)([+-]\d*)i\)\^2\$\./,
    solve: (q, m) => {
      const c = (s) => (s === "" || s === "+" ? 1 : s === "-" ? -1 : +s);
      const [a, b] = [c(m[2]), c(m[3])];
      const re = m[1] === "real";
      return { value: re ? a * a - b * b : 2 * a * b, text: `$(a+bi)^2=(a^2-b^2)+2abi$, with $a=${a}$, $b=${b}$.\n${re ? `Real part $=${neg(a)}^2-${neg(b)}^2=${a * a - b * b}$.` : `Imaginary part $=2(${a})(${b})=${2 * a * b}$.`}` };
    },
  },
  {
    name: "sum of powers of i",
    match: /Simplify \$((?:i\^\{\d+\}\+?)+)\$\./,
    solve: (q, m) => {
      const ps = [...m[1].matchAll(/i\^\{(\d+)\}/g)].map((x) => +x[1]);
      const vals = ps.map((p) => ipow(p));
      let re = 0, im = 0;
      for (const v of vals) ({ 1: () => re++, "-1": () => re--, i: () => im++, "-i": () => im-- })[v]();
      return {
        answer: `$${cx(re, im)}$`,
        text: `Powers of $i$ repeat every 4: $i^1=i$, $i^2=-1$, $i^3=-i$, $i^4=1$. Divide each power by 4 and keep the remainder.\n${ps.map((p, k) => `$i^{${p}}=${vals[k]}$`).join(", ")}; adding gives $${cx(re, im)}$.`,
      };
    },
  },
  {
    name: "powers of omega",
    match: /If \$\\omega\$ is a complex cube root of unity, simplify \$\\omega\^\{(\d+)\}\$\./,
    solve: (q, m) => {
      const n = +m[1], r = n % 3;
      const res = ["1", "\\omega", "\\omega^2"][r];
      return { answer: `$${res}$`, text: `Since $\\omega^3=1$, only the remainder of the power on division by 3 matters.\n$${n}=3\\times${Math.floor(n / 3)}+${r}$, so $\\omega^{${n}}=(\\omega^3)^{${Math.floor(n / 3)}}\\omega^{${r}}=${res}$.` };
    },
  },
  {
    name: "divide complex numbers",
    match: /If \$\((-?\d*)([+-]\d*)i\)\(x\+iy\)=(-?\d+)([+-]\d+)i\$ where \$x,y\\in\\mathbb\{R\}\$, find the value of \$(x|y)\$\./,
    solve: (q, m) => {
      const c = (s) => (s === "" || s === "+" ? 1 : s === "-" ? -1 : +s);
      const [a, b, p, r] = [c(m[1]), c(m[2]), +m[3], +m[4]];
      const n = a * a + b * b;
      const X = (p * a + r * b) / n, Y = (r * a - p * b) / n;
      return {
        value: m[5] === "x" ? X : Y,
        text:
          `$x+iy=\\dfrac{${cx(p, r)}}{${cx(a, b)}}$. Multiply top and bottom by the conjugate $${cx(a, -b)}$; the bottom becomes $${neg(a)}^2+${neg(b)}^2=${n}$.\n` +
          `Top: $(${cx(p, r)})(${cx(a, -b)})=${cx(p * a + r * b, r * a - p * b)}$, so $x+iy=${cx(X, Y)}$ and $${m[5]}=${m[5] === "x" ? X : Y}$.`,
      };
    },
  },
];
