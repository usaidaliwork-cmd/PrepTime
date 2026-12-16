// Answer checks for MATH-MB-batch-04.json (run via question_batches/check.mjs).
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
function only(cands, test) {
  const ok = Object.entries(cands).filter(([, v]) => test(v));
  if (ok.length !== 1) throw new Error(`${ok.length} options pass`);
  return ok[0][0];
}
const isPrime = (n) => n > 1 && [...Array(Math.floor(Math.sqrt(n)) - 1)].every((_, i) => n % (i + 2) !== 0);

export const checks = {
  "MATH-MB-2091": () => (assert(Math.abs(30 * 6 - (3 * 30 + 30 * 0.5)) === 75, "clock"), "$75^\\circ$"),
  "MATH-MB-2092": () => (assert((200 + 100) / ((72 * 1000) / 3600) === 15, "train"), "$15$ s"),
  "MATH-MB-2093": () => (assert((24 / 2 - 24 / 3) / 2 === 2, "stream"), "$2$ km/h"),
  "MATH-MB-2094": () => only({ "$28$": 28, "$26$": 26, "$24$": 24, "$30$": 30 }, (L) => L + (L - 2) + (L - 4) === 78),
  "MATH-MB-2095": () => only({ "$36$": 36, "$63$": 63, "$45$": 45, "$27$": 27 }, (n) => {
    const a = Math.floor(n / 10), b = n % 10;
    return a + b === 9 && 10 * b + a - n === 27;
  }),
  "MATH-MB-2096": () => only({ "$5124$": 5124, "$4126$": 4126, "$3212$": 3212, "$6130$": 6130 }, (n) => n % 12 === 0),
  "MATH-MB-2097": () => {
    const p = [];
    for (let n = 21; n < 40; n++) if (isPrime(n)) p.push(n);
    assert(p.join() === "23,29,31,37", p.join());
    return "$4$";
  },
  "MATH-MB-2098": () => (assert(near((8 / 27) ** (-2 / 3), 9 / 4), "index"), "$\\dfrac94$"),
  "MATH-MB-2099": () => (assert(near(Math.sqrt(50) + Math.sqrt(18) - Math.sqrt(8), 6 * Math.SQRT2), "surd"), "$6\\sqrt2$"),
  "MATH-MB-2100": () => (assert(near((Math.log(3) / Math.log(2)) * (Math.log(4) / Math.log(3)) * (Math.log(8) / Math.log(4)), 3), "log"), "$3$"),
  "MATH-MB-2101": () => (assert(near(1 - 0.8 * 0.9, 0.28), "disc"), "$28\\%$"),
  "MATH-MB-2102": () => (assert(near(((40 * 6) / (40 * 6 + 30 * 12)) * 50000, 20000), "share"), "Rs $20{,}000$"),
  "MATH-MB-2103": () => (assert(near(10000 * (1.1 ** 2 - 1) - 10000 * 0.1 * 2, 100), "diff"), "Rs $100$"),
  "MATH-MB-2104": () => (assert(360 / (180 - 140) === 9 && ((9 - 2) * 180) / 9 === 140, "n"), "$9$"),
  "MATH-MB-2105": () => (assert(near((60 / 360) * 36, 6), "sector"), "$6\\pi$ cm$^2$"),
  "MATH-MB-2106": () => (assert(near((40 / 360) * 18, 2), "arc"), "$2\\pi$ cm"),
  "MATH-MB-2107": () => (assert(near(20 * (3 / 2) ** 2, 45), "area"), "$45$ cm$^2$"),
  "MATH-MB-2108": () => (assert(near(2 ** 2 * 0.5, 2), "vol"), "it doubles"),
  "MATH-MB-2109": () => {
    const d = [8, 3, 11, 5, 9, 2].sort((a, b) => a - b);
    assert((d[2] + d[3]) / 2 === 6.5, "median");
    return "$6.5$";
  },
  "MATH-MB-2110": () => (assert(near(0.3 * 80 + 0.7 * 60, 66), "wmean"), "$66$"),
  "MATH-MB-2111": () => (assert(20 + 15 + 10 - 8 - 5 - 4 + 2 === 30, "venn"), "$30$"),
  "MATH-MB-2112": () => {
    const sol = (x) => Math.abs(x - 3) < 2;
    assert(sol(1.01) && sol(4.99) && !sol(1) && !sol(5) && !sol(0) && !sol(-0.5), "range");
    return "$1<x<5$";
  },
  "MATH-MB-2113": () => {
    assert([-3, 0, 2.5, 10].every((x) => near((x - 7) * (x + 2), x * x - 5 * x - 14)), "factor");
    return "$(x-7)(x+2)$";
  },
  "MATH-MB-2114": () => (assert(near((1 - 4 * (1 / 12 + 1 / 18)) * 18, 8), "days"), "$8$"),
  "MATH-MB-2115": () => (assert(near(0.15 * 0.4 * 500, 30), "pct"), "$30$"),
  "MATH-MB-2116": () => (assert((16 - 9) * 700 === 4900, "pipe"), "$4900\\pi$ cm$^3$"),
  "MATH-MB-2117": () => (assert(near(690 / 1.15, 600), "cost"), "Rs $600$"),
  "MATH-MB-2118": () => only({ "$9$": 9, "$15$": 15, "$12$": 12, "$6$": 6 }, (s) => near((s + 9) / ((s * 5) / 3 + 9), 3 / 4)),
  "MATH-MB-2119": () => only({ "$8, 15, 17$": [8, 15, 17], "$6, 8, 12$": [6, 8, 12], "$5, 12, 14$": [5, 12, 14], "$7, 24, 26$": [7, 24, 26] }, ([a, b, c]) => a * a + b * b === c * c),
  "MATH-MB-2120": () => (assert(49 - 25 === 24, "ring"), "$24\\pi$ m$^2$"),
};
