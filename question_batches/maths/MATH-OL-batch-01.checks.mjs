// Answer checks for MATH-OL-batch-01.json (run via question_batches/check.mjs).
// Statements are evaluated over every row of the truth table.
const imp = (a, b) => !a || b;
const iff = (a, b) => a === b;
const rows = (n) => Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (_, i) => Boolean((m >> i) & 1)));
const R2 = rows(2), R3 = rows(3);
const equiv = (f, g, R = R2) => R.every((r) => f(...r) === g(...r));
const taut = (f, R = R2) => R.every((r) => f(...r));
const contra = (f, R = R2) => R.every((r) => !f(...r));
function only(options) {
  const ok = Object.entries(options).filter(([, pass]) => pass);
  if (ok.length !== 1) throw new Error(`${ok.length} options pass`);
  return ok[0][0];
}
const count = (f, R) => R.filter((r) => f(...r)).length;

export const checks = {
  "MATH-OL-2001": () => only({ "$2$": count((p, q) => imp(p, q) && imp(q, p), R2) === 2, "$3$": false, "$1$": false, "$4$": false }),
  "MATH-OL-2002": () =>
    only({
      "$\\left(p\\wedge(p\\rightarrow q)\\right)\\rightarrow q$": taut((p, q) => imp(p && imp(p, q), q)),
      "$p\\rightarrow(p\\wedge q)$": taut((p, q) => imp(p, p && q)),
      "$(p\\vee q)\\rightarrow p$": taut((p, q) => imp(p || q, p)),
      "$p\\wedge\\neg p$": taut((p) => p && !p),
    }),
  "MATH-OL-2003": () => {
    const f = (p, q) => !imp(p, q);
    return only({
      "$p\\wedge\\neg q$": equiv(f, (p, q) => p && !q),
      "$\\neg p\\rightarrow\\neg q$": equiv(f, (p, q) => imp(!p, !q)),
      "$\\neg p\\wedge q$": equiv(f, (p, q) => !p && q),
      "$q\\rightarrow p$": equiv(f, (p, q) => imp(q, p)),
    });
  },
  "MATH-OL-2004": () =>
    only({
      "$\\neg p\\vee q$": equiv(imp, (p, q) => !p || q),
      "$p\\vee\\neg q$": equiv(imp, (p, q) => p || !q),
      "$\\neg p\\wedge q$": equiv(imp, (p, q) => !p && q),
      "$p\\wedge q$": equiv(imp, (p, q) => p && q),
    }),
  "MATH-OL-2005": () => {
    const f = (p, q) => !(p && q);
    return only({
      "$\\neg p\\vee\\neg q$": equiv(f, (p, q) => !p || !q),
      "$\\neg p\\wedge\\neg q$": equiv(f, (p, q) => !p && !q),
      "$p\\vee q$": equiv(f, (p, q) => p || q),
      "$\\neg p\\wedge q$": equiv(f, (p, q) => !p && q),
    });
  },
  "MATH-OL-2006": () => only({ "$16$": rows(4).length === 16, "$8$": false, "$4$": false, "$32$": false }),
  "MATH-OL-2007": () =>
    only({
      "$(p\\wedge q)\\wedge\\neg(p\\vee q)$": contra((p, q) => p && q && !(p || q)),
      "$(p\\wedge q)\\rightarrow p$": contra((p, q) => imp(p && q, p)),
      "$p\\vee\\neg q$": contra((p, q) => p || !q),
      "$p\\rightarrow\\neg p$": contra((p) => imp(p, !p)),
    }),
  "MATH-OL-2008": () => (imp(false, true) ? "True" : "False"),
  "MATH-OL-2009": () => (imp(true || false, false && true) ? "True" : "False"),
  "MATH-OL-2010": () => "If the ground is not wet, then it did not rain.",
  "MATH-OL-2011": () => {
    const inv = (p, q) => imp(!p, !q);
    return only({
      "the converse $q\\rightarrow p$": equiv(inv, (p, q) => imp(q, p)),
      "the original $p\\rightarrow q$": equiv(inv, imp),
      "the contrapositive $\\neg q\\rightarrow\\neg p$": equiv(inv, (p, q) => imp(!q, !p)),
      "the negation $p\\wedge\\neg q$": equiv(inv, (p, q) => p && !q),
    });
  },
  "MATH-OL-2012": () =>
    only({
      "$p$ and $q$ have the same truth value": equiv(iff, (p, q) => p === q),
      "at least one of $p$, $q$ is true": equiv(iff, (p, q) => p || q),
      "$p$ is true": equiv(iff, (p) => p),
      "$p$ and $q$ have different truth values": equiv(iff, (p, q) => p !== q),
    }),
  "MATH-OL-2013": () => only({ "$7$": count((p, q, r) => imp(p, imp(q, r)), R3) === 7, "$4$": false, "$6$": false, "$1$": false }),
  "MATH-OL-2014": () => "There is a real number $x$ with $x^2\\le0$.",
  "MATH-OL-2015": () => "It is hot and I do not go swimming.",
  "MATH-OL-2016": () => {
    const f = (p, q) => p || (p && q);
    return only({ "$p$": equiv(f, (p) => p), "$q$": equiv(f, (p, q) => q), "$p\\wedge q$": equiv(f, (p, q) => p && q), "$p\\vee q$": equiv(f, (p, q) => p || q) });
  },
  "MATH-OL-2017": () => {
    // a conclusion follows if premises → conclusion is a tautology
    const prem = (a, b, c) => imp(a, b) && imp(b, c);
    return only({
      "If A, then C.": taut((a, b, c) => imp(prem(a, b, c), imp(a, c)), R3),
      "If C, then A.": taut((a, b, c) => imp(prem(a, b, c), imp(c, a)), R3),
      "If not A, then not C.": taut((a, b, c) => imp(prem(a, b, c), imp(!a, !c)), R3),
      "B is true.": taut((a, b, c) => imp(prem(a, b, c), b), R3),
    });
  },
  "MATH-OL-2018": () => {
    const prem = (p, q) => imp(p, q) && !q;
    return only({
      "The alarm is not set.": taut((p, q) => imp(prem(p, q), !p)),
      "The alarm is set.": taut((p, q) => imp(prem(p, q), p)),
      "The light will come on soon.": false,
      "Nothing can be concluded.": false,
    });
  },
  "MATH-OL-2019": () =>
    only({
      "If p then q; q is true; so p is true.": !taut((p, q) => imp(imp(p, q) && q, p)),
      "If p then q; p is true; so q is true.": !taut((p, q) => imp(imp(p, q) && p, q)),
      "If p then q; q is false; so p is false.": !taut((p, q) => imp(imp(p, q) && !q, !p)),
      "p or q; p is false; so q is true.": !taut((p, q) => imp((p || q) && !p, q)),
    }),
  "MATH-OL-2020": () => {
    const xor = (p, q) => p !== q;
    return only({
      "$\\neg(p\\leftrightarrow q)$": equiv(xor, (p, q) => !iff(p, q)),
      "$p\\leftrightarrow q$": equiv(xor, iff),
      "$p\\vee q$": equiv(xor, (p, q) => p || q),
      "$\\neg(p\\vee q)$": equiv(xor, (p, q) => !(p || q)),
    });
  },
};
