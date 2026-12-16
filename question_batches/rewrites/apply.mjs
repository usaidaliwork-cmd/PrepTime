// Builds an import file from a chunk exported by export.mjs and its new solutions.
//
//   node question_batches/rewrites/apply.mjs question_batches/rewrites/PHY-hard-01
//
// Reads <chunk>.source.json (the live questions) and <chunk>.solutions.json
// ({ "PHY-KN-1001": "new step-by-step solution", ... }) and writes <chunk>.json, which is
// identical to the source except for the solutions. Then import it with
//   npm run import:batch -- question_batches/rewrites/<chunk>.json --apply
// Checks: every question gets a new, longer solution; every formula renders with KaTeX;
// nothing but the solution changes (so the correct answer can never move).
import { readFileSync, writeFileSync } from "node:fs";
import katex from "katex";
import { validateBank } from "../../src/features/admin/import/questions.ts";
import { splitMath } from "../../src/components/math/splitMath.ts";

// --partial: only the questions that have a new solution go into <chunk>.json (the rest
// are left as they are live, to be done in a later pass).
const partial = process.argv.includes("--partial");
const base = (process.argv[2] ?? "").replace(/(\.source|\.solutions)?\.json$/, "");
const solutions = JSON.parse(readFileSync(`${base}.solutions.json`, "utf8"));
const source = JSON.parse(readFileSync(`${base}.source.json`, "utf8")).filter((q) => !partial || q.id in solutions);
let ok = true;
const fail = (id, msg) => {
  ok = false;
  console.log(`${id}: ${msg}`);
};

const out = source.map((q) => {
  const s = solutions[q.id];
  if (typeof s !== "string") {
    fail(q.id, "no new solution");
    return q;
  }
  if (s.length < 60 || s.length <= q.solution.length) fail(q.id, "new solution is not longer working");
  if (!s.includes("\n")) fail(q.id, "new solution should be at least two steps (lines)");
  for (const part of splitMath(s)) {
    if (part.type !== "math") continue;
    try {
      katex.renderToString(part.value, { displayMode: part.display, throwOnError: true, strict: "ignore", trust: false });
    } catch (e) {
      fail(q.id, `formula does not render: ${part.raw} (${e.message.split("\n")[0]})`);
    }
  }
  return { ...q, solution: s };
});
for (const id of Object.keys(solutions)) if (!source.some((q) => q.id === id)) fail(id, "solution for a question not in this chunk");

const code = String(source[0]?.id ?? "").split("-")[0];
for (const p of validateBank(out, code).problems) fail(p.id, `${p.level}: ${p.message}`);
// Paranoia: only the solution may differ from the live question.
out.forEach((q, i) => {
  const { solution: _a, ...rest } = q;
  const { solution: _b, ...orig } = source[i];
  if (JSON.stringify(rest) !== JSON.stringify(orig)) fail(q.id, "something other than the solution changed");
});

if (ok) writeFileSync(`${base}.json`, JSON.stringify(out, null, 2) + "\n");
console.log(ok ? `OK: ${out.length} solutions ready in ${base}.json` : "PROBLEMS FOUND (nothing written)");
process.exit(ok ? 0 : 1);
