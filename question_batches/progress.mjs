// Rebuilds the "Imported so far" table in question_batches/README.md from the batch files.
// Usage: node question_batches/progress.mjs
import { readFileSync, readdirSync, writeFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const rows = [];
const totals = { all: 0, maths: 0, physics: 0, hard: 0 };
for (const folder of ["maths", "physics"]) {
  const dir = join(here, folder);
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort((a, b) => statSync(join(dir, a)).birthtimeMs - statSync(join(dir, b)).birthtimeMs);
  for (const f of files) {
    const qs = JSON.parse(readFileSync(join(dir, f), "utf8"));
    const n = (d) => qs.filter((q) => q.difficulty === d).length;
    rows.push(`| ${folder}/${f} | ${qs[0].topic} | ${qs.length} | ${n("easy")} / ${n("medium")} / ${n("hard")} |`);
    totals.all += qs.length;
    totals[folder] += qs.length;
    totals.hard += n("hard");
  }
}
const table = [
  "| File | Topic | Qs | Easy / Medium / Hard |",
  "|---|---|---|---|",
  ...rows,
  "",
  `Total new: ${totals.all} (Maths ${totals.maths}, Physics ${totals.physics}; ${totals.hard} hard).`,
].join("\n");

const readmePath = join(here, "README.md");
const readme = readFileSync(readmePath, "utf8");
const start = readme.indexOf("## Imported so far");
const end = readme.indexOf("## Still to do");
if (start < 0 || end < 0) throw new Error("README headings not found");
writeFileSync(readmePath, `${readme.slice(0, start)}## Imported so far\n\nRebuilt by \`node question_batches/progress.mjs\`.\n\n${table}\n\n${readme.slice(end)}`);
console.log(`README updated: ${rows.length} batches, ${totals.all} questions, ${totals.hard} hard.`);
