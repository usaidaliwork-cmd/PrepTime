/**
 * Imports the question bank JSON files into Supabase.
 *
 *   npm run import:questions              dry run: validate and print the report, change nothing
 *   npm run import:questions -- --apply   validate, then import into the database
 *   add --subject=physics                 to import one subject only
 *   add --with-weights                    to also reset topic mock weights from the
 *                                         weightage files (off by default: the NET-aligned
 *                                         weights come from migration 20261216000012)
 *
 * Safe to re-run: unchanged questions are skipped, changed ones become a new
 * version (old attempts keep the old version), and questions edited in the
 * admin panel are never overwritten.
 *
 * To add a subject later (e.g. Chemistry), add one line to SUBJECTS below.
 */
import { createClient } from "@supabase/supabase-js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  parseWeightage,
  summarise,
  validateBank,
  type ImportQuestion,
  type Problem,
} from "../src/features/admin/import/questions.ts";

const BANK_DIR = join(process.cwd(), "data", "NUST_Question_Bank");

const SUBJECTS = [
  { slug: "mathematics", name: "Mathematics", code: "MATH", file: "mathematics/math_bank_3000.json", weightage: "mathematics/math_weightage.json" },
  { slug: "physics", name: "Physics", code: "PHY", file: "physics/physics_bank_1800.json", weightage: "physics/physics_weightage.json" },
  { slug: "english", name: "English", code: "ENG", file: "english/english_bank_1200.json", weightage: "english/english_weightage.json" },
];

const BATCH_SIZE = 250;

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const withWeights = args.includes("--with-weights");
const onlySubject = args.find((a) => a.startsWith("--subject="))?.split("=")[1];

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(join(BANK_DIR, path), "utf8"));
}

function line(text = "") {
  console.log(text);
}

type SubjectPlan = {
  subject: (typeof SUBJECTS)[number];
  questions: ImportQuestion[];
  problems: Problem[];
  weights: Record<string, number>;
};

// ---------- 1. Validate every file (always) ----------
const plans: SubjectPlan[] = [];
const subjects = SUBJECTS.filter((s) => !onlySubject || s.slug === onlySubject);
if (subjects.length === 0) {
  console.error(`Unknown subject "${onlySubject}". Known: ${SUBJECTS.map((s) => s.slug).join(", ")}`);
  process.exit(1);
}

line(`QUESTION IMPORT ${apply ? "(APPLY)" : "(DRY RUN: nothing will be changed)"}`);
line("=".repeat(60));

for (const subject of subjects) {
  const { questions, problems } = validateBank(readJson(subject.file), subject.code);
  const weights = existsSync(join(BANK_DIR, subject.weightage)) ? parseWeightage(readJson(subject.weightage)) : {};
  plans.push({ subject, questions, problems, weights });

  const s = summarise(questions);
  const errors = problems.filter((p) => p.level === "error").length;
  const warnings = problems.length - errors;
  line(`\n${subject.name}: ${s.total} valid questions  (errors: ${errors}, warnings: ${warnings})`);
  line(`  difficulty: easy ${s.byDifficulty.easy}, medium ${s.byDifficulty.medium}, hard ${s.byDifficulty.hard}`);
  line("  topic                                          questions  mock weight %");
  for (const [topic, n] of Object.entries(s.byTopic).sort((a, b) => b[1] - a[1])) {
    const w = weights[topic];
    line(`  ${topic.padEnd(46)} ${String(n).padStart(9)}  ${w === undefined ? "   MISSING" : w.toFixed(1).padStart(10)}`);
  }
  for (const name of Object.keys(weights).filter((t) => !(t in s.byTopic))) {
    line(`  ! weightage lists "${name}" but no questions have that topic`);
  }
  for (const p of problems.slice(0, 15)) line(`  ${p.level.toUpperCase()} ${p.id}: ${p.message}`);
  if (problems.length > 15) line(`  ... and ${problems.length - 15} more (see scripts/output/import-report.json)`);
}

const total = plans.reduce((a, p) => a + p.questions.length, 0);
const totalErrors = plans.reduce((a, p) => a + p.problems.filter((x) => x.level === "error").length, 0);
line(`\nTOTAL: ${total} valid questions, ${totalErrors} rejected`);

mkdirSync(join(process.cwd(), "scripts", "output"), { recursive: true });
writeFileSync(
  join(process.cwd(), "scripts", "output", "import-report.json"),
  JSON.stringify(
    plans.map((p) => ({ subject: p.subject.slug, summary: summarise(p.questions), weights: p.weights, problems: p.problems })),
    null,
    2,
  ),
);

if (!apply) {
  line("\nDry run finished. Run with --apply to import.");
  process.exit(0);
}

// ---------- 2. Import (only with --apply) ----------
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey || serviceKey.includes("your-")) {
  console.error("\nMissing Supabase settings. Fill in .env.local (see .env.example).");
  process.exit(1);
}
const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

line("\nImporting...");
let failed = false;
for (const plan of plans) {
  const { subject, questions, weights } = plan;

  // Find the subject, or create it (for new subjects such as Chemistry).
  let { data: row } = await db.from("subjects").select("id").eq("slug", subject.slug).maybeSingle();
  if (!row) {
    const created = await db
      .from("subjects")
      .insert({ slug: subject.slug, name: subject.name, code: subject.code, has_latex: questions.some((q) => q.has_latex) })
      .select("id")
      .single();
    if (created.error) throw created.error;
    row = created.data;
    line(`  created subject ${subject.name} (link it to an exam in the admin panel)`);
  }

  const totals = { inserted: 0, updated: 0, unchanged: 0, protected: [] as string[] };
  for (let i = 0; i < questions.length; i += BATCH_SIZE) {
    const batch = questions.slice(i, i + BATCH_SIZE);
    const { data, error } = await db.rpc("import_question_batch", { p_subject_id: row.id, p_questions: batch });
    if (error) {
      console.error(`  ${subject.name}: batch starting at ${batch[0].external_id} failed: ${error.message}`);
      failed = true;
      break;
    }
    totals.inserted += data.inserted;
    totals.updated += data.updated;
    totals.unchanged += data.unchanged;
    totals.protected.push(...data.protected_admin_edits);
    process.stdout.write(`\r  ${subject.name}: ${Math.min(i + BATCH_SIZE, questions.length)}/${questions.length}`);
  }
  line(
    `\r  ${subject.name}: ${totals.inserted} new, ${totals.updated} updated (new version), ${totals.unchanged} unchanged` +
      (totals.protected.length ? `, ${totals.protected.length} skipped because edited in admin panel` : ""),
  );

  if (withWeights && Object.keys(weights).length) {
    const { data: unmatched, error } = await db.rpc("set_topic_weights", { p_subject_id: row.id, p_weights: weights });
    if (error) {
      console.error(`  ${subject.name}: could not set topic weights: ${error.message}`);
      failed = true;
    } else if (unmatched.length) {
      line(`  ! weights for unknown topics: ${unmatched.join(", ")}`);
    }
  }

  const { count } = await db
    .from("questions")
    .select("id", { count: "exact", head: true })
    .eq("subject_id", row.id)
    .eq("is_current", true);
  line(`  ${subject.name}: ${count} current questions now in the database`);
}

line(failed ? "\nFinished WITH ERRORS (see above)." : "\nImport finished.");
process.exit(failed ? 1 : 0);
