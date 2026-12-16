// Checks a batch of new questions before import.
//
//   node question_batches/check.mjs question_batches/maths/MATH-CS-batch-02.json [--shuffle]
//
// 1. Runs the same validation as Admin -> Import (validateBank).
// 2. Loads the batch's answer checks from <batch>.checks.mjs (same folder, same name)
//    and recomputes every answer: each check returns the exact text of the correct
//    option, which must be the option marked in "answer" and appear only once.
// 3. With --shuffle (only when everything passes): spreads the correct answers over
//    A-D and rewrites the file.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import katex from "katex";
import { validateBank } from "../src/features/admin/import/questions.ts";
import { splitMath } from "../src/components/math/splitMath.ts";

const L = ["A", "B", "C", "D"];
const file = resolve(process.argv[2] ?? "");
if (!existsSync(file)) {
  console.error("Usage: node question_batches/check.mjs <batch.json> [--shuffle]");
  process.exit(1);
}
const checksFile = file.replace(/\.json$/, ".checks.mjs");
if (!existsSync(checksFile)) {
  console.error(`Missing answer checks: ${checksFile}`);
  process.exit(1);
}
const { checks } = await import(pathToFileURL(checksFile).href);
const batch = JSON.parse(readFileSync(file, "utf8"));

let ok = true;
const fail = (id, msg) => {
  ok = false;
  console.log(`${id}: ${msg}`);
};

const code = String(batch[0]?.id ?? "").split("-")[0];
const { problems } = validateBank(batch, code);
for (const p of problems) fail(p.id, `${p.level}: ${p.message}`);

for (const q of batch) {
  // Every formula must render with KaTeX, exactly as the site splits and renders it.
  for (const text of [q.question, ...q.options, q.solution]) {
    for (const part of splitMath(text)) {
      if (part.type !== "math") continue;
      try {
        katex.renderToString(part.value, { displayMode: part.display, throwOnError: true, strict: "ignore", trust: false });
      } catch (e) {
        fail(q.id, `formula does not render: ${part.raw} (${e.message.split("\n")[0]})`);
      }
    }
  }
  if (!/-2\d{3}$/.test(q.id)) fail(q.id, "new questions use ids 2001-2999");
  if (!q.solution || q.solution.length < 40) fail(q.id, "solution too short: show the working");
  const check = checks[q.id];
  if (!check) {
    fail(q.id, "no answer check");
    continue;
  }
  try {
    const want = check();
    const got = q.options[L.indexOf(q.answer)];
    if (got !== want) fail(q.id, `marked ${q.answer} = ${got}, but the check says ${want}`);
    else if (q.options.filter((o) => o === want).length !== 1) fail(q.id, "correct option appears more than once");
  } catch (e) {
    fail(q.id, `check failed: ${e.message}`);
  }
}
for (const id of Object.keys(checks)) if (!batch.some((q) => q.id === id)) fail(id, "check has no question");

if (ok && process.argv.includes("--shuffle")) {
  batch.forEach((q, i) => {
    const correct = q.options[L.indexOf(q.answer)];
    const others = q.options.filter((o) => o !== correct);
    const pos = (i * 7 + 1) % 4;
    q.options = [...others.slice(0, pos), correct, ...others.slice(pos)];
    q.answer = L[pos];
  });
  writeFileSync(file, JSON.stringify(batch, null, 2) + "\n");
}

const counts = { easy: 0, medium: 0, hard: 0 };
for (const q of batch) counts[q.difficulty]++;
console.log(
  ok
    ? `OK: all ${batch.length} answers check out (easy ${counts.easy}, medium ${counts.medium}, hard ${counts.hard}; answers ${batch.map((q) => q.answer).join("")}).`
    : "PROBLEMS FOUND",
);
process.exit(ok ? 0 : 1);
