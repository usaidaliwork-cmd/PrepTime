// Exports live Maths and Physics questions whose solutions are one-liners, so they
// can be rewritten as step-by-step working (step 6 of the question-bank plan).
//
//   node --env-file-if-exists=.env.local question_batches/rewrites/export.mjs
//
// Writes question_batches/rewrites/<SUBJ>-<difficulty>-NN.source.json, 25 questions each,
// in the same format as a question batch (current text, options and answer, as live).
// Questions an admin has edited are left out: the importer would not touch them anyway.
import { createClient } from "@supabase/supabase-js";
import { writeFileSync, readdirSync } from "node:fs";

const SHORT = 80; // a solution under this many characters counts as a one-liner
const PER_FILE = 25;
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const dir = new URL(".", import.meta.url);
const done = new Set(readdirSync(dir).filter((f) => f.endsWith(".source.json")));

for (const [slug, code] of [["physics", "PHY"], ["mathematics", "MATH"]]) {
  const { data: subject } = await db.from("subjects").select("id").eq("slug", slug).single();
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("questions")
      .select("id, external_id, version, subtopic, difficulty, style, question_text, options, topics(name), question_keys(correct_option, solution)")
      .eq("subject_id", subject.id)
      .eq("is_current", true)
      .eq("is_active", true)
      .order("external_id")
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  for (const diff of ["hard", "medium", "easy"]) {
    const qs = rows
      .filter((r) => r.difficulty === diff)
      .map((r) => ({ r, key: Array.isArray(r.question_keys) ? r.question_keys[0] : r.question_keys }))
      .filter(({ r }) => !/-2\d{3}$/.test(r.external_id)) // our new batches already show working
      .filter(({ key }) => key && key.solution.length < SHORT)
      .map(({ r, key }) => ({
        id: r.external_id,
        topic: r.topics.name,
        subtopic: r.subtopic,
        difficulty: r.difficulty,
        style: r.style ?? "",
        question: r.question_text,
        options: r.options,
        answer: "ABCD"[key.correct_option],
        solution: key.solution,
      }));
    for (let i = 0; i * PER_FILE < qs.length; i++) {
      const name = `${code}-${diff}-${String(i + 1).padStart(2, "0")}.source.json`;
      if (done.has(name)) continue; // never overwrite a chunk that may be in progress
      writeFileSync(new URL(name, dir), JSON.stringify(qs.slice(i * PER_FILE, (i + 1) * PER_FILE), null, 2) + "\n");
    }
    console.log(`${code} ${diff}: ${qs.length} one-line solutions (${Math.ceil(qs.length / PER_FILE)} files)`);
  }
}
