/**
 * Imports new question batches from question_batches/ into Supabase.
 *
 *   npm run import:batch -- question_batches/maths/MATH-CS-batch-01.json [more files]
 *       dry run: validate, check topics exist, change nothing
 *   add --apply to import
 *
 * The subject comes from the id prefix (MATH, PHY, ENG). Every topic must already
 * exist (a misspelt topic would silently create a new one), unless --allow-new-topic.
 * Run question_batches/check.mjs on each batch first: it verifies the answers.
 * Safe to re-run: unchanged questions are skipped, changed ones become a new version.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { validateBank, type ImportQuestion } from "../src/features/admin/import/questions.ts";

const SUBJECT_BY_CODE: Record<string, string> = { MATH: "mathematics", PHY: "physics", ENG: "english" };

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const allowNewTopic = args.includes("--allow-new-topic");
const files = args.filter((a) => !a.startsWith("--"));
if (!files.length) {
  console.error("Usage: npm run import:batch -- <batch.json> [...] [--apply]");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey || serviceKey.includes("your-")) {
  console.error("Missing Supabase settings. Fill in .env.local (see .env.example).");
  process.exit(1);
}
const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

type Plan = { file: string; subjectId: string; questions: ImportQuestion[] };
const plans: Plan[] = [];
let bad = false;

for (const file of files) {
  const input: unknown = JSON.parse(readFileSync(file, "utf8"));
  const first = Array.isArray(input) ? (input[0] as { id?: string })?.id ?? "" : "";
  const code = first.split("-")[0];
  const slug = SUBJECT_BY_CODE[code];
  if (!slug) {
    console.error(`${file}: unknown subject code "${code}"`);
    bad = true;
    continue;
  }
  const { questions, problems } = validateBank(input, code);
  const errors = problems.filter((p) => p.level === "error");
  for (const p of problems) console.log(`  ${file} ${p.id}: ${p.level}: ${p.message}`);
  if (errors.length) {
    bad = true;
    continue;
  }

  const { data: subject } = await db.from("subjects").select("id").eq("slug", slug).single();
  const { data: topics } = await db
    .from("topics")
    .select("name")
    .eq("subject_id", subject!.id)
    .is("parent_topic_id", null);
  const known = new Set((topics ?? []).map((t) => t.name.toLowerCase()));
  const unknown = [...new Set(questions.map((q) => q.topic))].filter((t) => !known.has(t.toLowerCase()));
  if (unknown.length && !allowNewTopic) {
    console.error(`${file}: topics not in the database: ${unknown.join(", ")} (fix the name, or pass --allow-new-topic)`);
    bad = true;
    continue;
  }

  const { data: existing } = await db
    .from("questions")
    .select("external_id")
    .in("external_id", questions.map((q) => q.external_id))
    .eq("is_current", true);
  // Same question text already in the bank under another id = a duplicate. Only new
  // questions are checked: ones already in the bank (such as a solution rewrite) may share a
  // stem with another old question that has different options.
  const ids = new Set(questions.map((q) => q.external_id));
  const already = new Set((existing ?? []).map((r) => r.external_id));
  const fresh = questions.filter((q) => !already.has(q.external_id));
  const { data: sameText } = fresh.length
    ? await db
        .from("questions")
        .select("external_id, question_text")
        .in("question_text", fresh.map((q) => q.question_text))
        .eq("is_current", true)
    : { data: [] as { external_id: string; question_text: string }[] };
  const dupes = (sameText ?? []).filter((r) => !ids.has(r.external_id));
  if (dupes.length) {
    for (const d of dupes) console.error(`  ${file}: same question text as ${d.external_id}: ${d.question_text.slice(0, 80)}`);
    bad = true;
    continue;
  }

  const by = (d: string) => questions.filter((q) => q.difficulty === d).length;
  console.log(
    `${file}: ${questions.length} valid (${slug}; easy ${by("easy")}, medium ${by("medium")}, hard ${by("hard")}); ` +
      `${existing?.length ?? 0} already in the database`,
  );
  plans.push({ file, subjectId: subject!.id, questions });
}

if (bad) {
  console.error("\nNothing imported: fix the problems above.");
  process.exit(1);
}
if (!apply) {
  console.log("\nDry run finished. Run with --apply to import.");
  process.exit(0);
}

for (const plan of plans) {
  const { data, error } = await db.rpc("import_question_batch", {
    p_subject_id: plan.subjectId,
    p_questions: plan.questions,
  });
  if (error) {
    console.error(`${plan.file}: import failed: ${error.message}`);
    process.exit(1);
  }
  console.log(
    `${plan.file}: ${data.inserted} new, ${data.updated} updated, ${data.unchanged} unchanged` +
      (data.protected_admin_edits.length ? `, ${data.protected_admin_edits.length} skipped (edited in admin)` : ""),
  );
}
