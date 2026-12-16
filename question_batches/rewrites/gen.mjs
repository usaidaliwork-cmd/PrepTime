// Writes <chunk>.solutions.json for an exported chunk, from two sources:
//   1. templates.mjs: for question families generated from one pattern, the working is
//      rebuilt from the question's own numbers, and the computed answer must equal the
//      option marked correct (otherwise this script stops: never guess).
//   2. <chunk>.hand.json (optional): solutions written by hand for everything else.
//
//   node question_batches/rewrites/gen.mjs question_batches/rewrites/MATH-hard-02
//
// Lists any question that has neither, so it can be added to the .hand.json file.
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { templates, num } from "./templates.mjs";

const base = (process.argv[2] ?? "").replace(/(\.source|\.solutions|\.hand)?\.json$/, "");
const source = JSON.parse(readFileSync(`${base}.source.json`, "utf8"));
const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});
// Hand-written solutions: per chunk, plus hand/*.json files keyed by id for any chunk.
const handDir = new URL("./hand/", import.meta.url);
const hand = { ...read(`${base}.hand.json`) };
if (existsSync(handDir)) for (const f of readdirSync(handDir)) Object.assign(hand, read(new URL(f, handDir)));
const out = {};
const missing = [];
let bad = false;

for (const q of source) {
  if (hand[q.id]) {
    out[q.id] = hand[q.id];
    continue;
  }
  const t = templates.find((t) => t.match.test(q.question));
  if (!t) {
    missing.push(q);
    continue;
  }
  const marked = q.options["ABCD".indexOf(q.answer)];
  let res;
  try {
    // ans: the marked option without its $ signs, for templates that quote it as the final value
    res = t.solve(q, q.question.match(t.match), marked.replace(/^\$|\$$/g, ""), num);
  } catch (e) {
    console.log(`${q.id}: template "${t.name}" failed: ${e.message}`);
    bad = true;
    continue;
  }
  const { text, answer, value } = res;
  // A template either names the answer string exactly, or gives its numeric value: then the
  // marked option must have that value and no other option may.
  let ok;
  if (value !== undefined) {
    const close = (o) => {
      const v = num(o);
      return v !== null && Math.abs(v - value) <= 1e-6 * Math.max(1, Math.abs(value));
    };
    ok = close(marked) && q.options.filter(close).length === 1;
  } else ok = answer === marked && (!res.check || res.check());
  if (!ok) {
    console.log(`${q.id}: template "${t.name}" gives ${answer ?? value}, but the marked answer is ${marked}`);
    bad = true;
    continue;
  }
  out[q.id] = text.replaceAll("{ANS}", marked.replace(/^\$|\$$/g, ""));
}

for (const q of missing) console.log(`NEEDS HAND: ${q.id} | ${q.question} | ${q.options.join(" / ")} | ans ${q.answer} | ${q.solution}`);
if (bad) process.exit(1);
writeFileSync(`${base}.solutions.json`, JSON.stringify(out, null, 2) + "\n");
console.log(`${Object.keys(out).length} of ${source.length} solutions written (${missing.length} still need writing by hand)`);
