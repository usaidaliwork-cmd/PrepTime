// Answer checks for MATH-MB-batch-03.json (run via question_batches/check.mjs).
const assert = (c, m) => {
  if (!c) throw new Error(m);
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
// pick the option whose candidate value satisfies the condition; exactly one must
function only(cands, test) {
  const ok = Object.entries(cands).filter(([, v]) => test(v));
  if (ok.length !== 1) throw new Error(`${ok.length} options pass`);
  return ok[0][0];
}

export const checks = {
  "MATH-MB-2061": () => (assert(150 / 2.5 === 60, "speed"), "$60$ km/h"),
  "MATH-MB-2062": () => (assert(near(60 / (30 / 15 + 30 / 10), 12), "avg"), "$12$ km/h"),
  "MATH-MB-2063": () => (assert(300 / (70 + 80) === 2, "meet"), "$2$ hours"),
  "MATH-MB-2064": () => (assert(near((72 * 1000) / 3600, 20), "conv"), "$20$ m/s"),
  "MATH-MB-2065": () => only({ "$12$": 12, "$24$": 24, "$36$": 36, "$6$": 6 }, (x) => 3 * x + 12 === 2 * (x + 12)),
  "MATH-MB-2066": () => only({ "$32$": 32, "$18$": 18, "$36$": 36, "$25$": 25 }, (L) => L - (50 - L) === 14),
  "MATH-MB-2067": () => only({ "$10$ L": 10, "$5$ L": 5, "$20$ L": 20, "$6$ L": 6 }, (w) => near(6 / (20 + w), 0.2)),
  "MATH-MB-2068": () => (assert(near(1200 * 0.85, 1020), "disc"), "Rs $1020$"),
  "MATH-MB-2069": () => only({ "Rs $500$": 500, "Rs $480$": 480, "Rs $580$": 580, "Rs $720$": 720 }, (p) => near(p * 1.2, 600)),
  "MATH-MB-2070": () => (assert(near((2 / 50) * 100, 4), "err"), "$4\\%$"),
  "MATH-MB-2071": () => (assert(Math.hypot(6, 8) === 10, "dist"), "$10$"),
  "MATH-MB-2072": () => (assert((11 - 3) / (6 - 2) === 2, "slope"), "$2$"),
  "MATH-MB-2073": () => (assert(Math.sqrt(169 - 25) === 12, "adj"), "$\\dfrac{5}{12}$"),
  "MATH-MB-2074": () => (assert(near(20 * Math.tan(Math.PI / 4), 20), "tower"), "$20$ m"),
  "MATH-MB-2075": () => (assert(0.5 * (8 + 12) * 5 === 50, "trap"), "$50$ cm$^2$"),
  "MATH-MB-2076": () => (assert(Math.sqrt(150 / 6) ** 3 === 125, "cube"), "$125$ cm$^3$"),
  "MATH-MB-2077": () => (assert((2 * 3) ** 3 / 3 ** 3 === 8, "scale"), "$8$"),
  "MATH-MB-2078": () => (assert(Math.hypot(12, 34 / 2 - 12) === 13, "diag"), "$13$ cm"),
  "MATH-MB-2079": () => (assert(180 - 65 === 115, "co-int"), "$115^\\circ$"),
  "MATH-MB-2080": () => (assert((180 / 9) * 4 === 80, "ratio"), "$80^\\circ$"),
  "MATH-MB-2081": () => {
    const p = (x) => x ** 3 - 2 * x ** 2 + 5;
    assert(p(-1) === 2, "rem");
    return "$2$";
  },
  "MATH-MB-2082": () => only({ "$-1$": -1, "$1$": 1, "$2$": 2, "$-2$": -2 }, (k) => 8 + 4 * k - 8 + 4 === 0),
  "MATH-MB-2083": () => {
    const x = 2 + Math.sqrt(3); // x + 1/x = 4
    assert(near(x + 1 / x, 4) && near(x * x + 1 / (x * x), 14), "sq");
    return "$14$";
  },
  "MATH-MB-2084": () => (assert(5 ** 3 - 2 ** 3 === 117 && 5 - 2 === 3 && 5 * 2 === 10, "cube"), "$117$"),
  "MATH-MB-2085": () => (assert((9000 / 9) * 4 === 4000, "share"), "Rs $4000$"),
  "MATH-MB-2086": () => (assert((20 * 60 + 30 * 70) / 50 === 66, "mean"), "$66$"),
  "MATH-MB-2087": () => {
    const d = [12, 7, 19, 3, 15];
    assert(Math.max(...d) - Math.min(...d) === 16, "range");
    return "$16$";
  },
  "MATH-MB-2088": () => (assert(5 * 12 - 4 * 10 === 20, "removed"), "$20$"),
  "MATH-MB-2089": () => only({ "$12$": 12, "$7$": 7, "$\\dfrac{49}{12}$": 49 / 12, "$84$": 84 }, (x) => near(x / 3 + x / 4, 7)),
  "MATH-MB-2090": () => only({ "$7$ m": 7, "$12$ m": 12, "$9$ m": 9, "$6$ m": 6 }, (w) => w * (w + 5) === 84),
};
