// Fills the two Supabase keys into .env.local, using your logged-in Supabase CLI.
// Run it yourself:  node scripts/fill-env-keys.mjs
// It never prints the key values, only whether each one was found and saved.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const ENV_FILE = ".env.local";

if (!existsSync(ENV_FILE)) {
  console.error("No .env.local found. Run:  Copy-Item .env.example .env.local");
  process.exit(1);
}

let raw;
try {
  raw = execFileSync(
    "npx",
    ["supabase", "projects", "api-keys", "--reveal", "--output-format", "json", "--agent", "no"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], shell: process.platform === "win32" },
  );
} catch {
  console.error("Could not get keys from Supabase. Check that `npx supabase login` and `npx supabase link` worked.");
  process.exit(1);
}

// Collect every string in the CLI's JSON output, along with the object it sits in.
const found = { publishable: null, secret: null, anon: null, serviceRole: null };
function walk(node) {
  if (Array.isArray(node)) return node.forEach(walk);
  if (!node || typeof node !== "object") return;
  const name = String(node.name ?? node.id ?? "").toLowerCase();
  for (const value of Object.values(node)) {
    if (typeof value !== "string") continue;
    if (value.startsWith("sb_publishable_") && !found.publishable) found.publishable = value;
    else if (value.startsWith("sb_secret_") && !value.includes("·") && !value.includes("*") && !found.secret)
      found.secret = value;
    else if (value.startsWith("eyJ") && name === "anon") found.anon = value;
    else if (value.startsWith("eyJ") && name === "service_role") found.serviceRole = value;
  }
  Object.values(node).forEach(walk);
}
try {
  const start = raw.search(/[[{]/);
  walk(JSON.parse(raw.slice(start)));
} catch {
  console.error("Supabase's reply was not in the expected format. Please paste the keys into .env.local by hand.");
  process.exit(1);
}

// Prefer the new key pair; fall back to the legacy pair. Never mix them.
const pair =
  found.publishable && found.secret
    ? { publicKey: found.publishable, secretKey: found.secret, kind: "new (sb_publishable_ / sb_secret_)" }
    : found.anon && found.serviceRole
      ? { publicKey: found.anon, secretKey: found.serviceRole, kind: "legacy (anon / service_role)" }
      : null;

if (!pair) {
  console.error("Could not find a matching pair of keys. Please paste them into .env.local by hand.");
  process.exit(1);
}

const lines = readFileSync(ENV_FILE, "utf8").split(/\r?\n/);
const set = (key, value) => {
  const i = lines.findIndex((l) => l.startsWith(`${key}=`));
  if (i >= 0) lines[i] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
};
set("NEXT_PUBLIC_SUPABASE_ANON_KEY", pair.publicKey);
set("SUPABASE_SERVICE_ROLE_KEY", pair.secretKey);
writeFileSync(ENV_FILE, lines.join("\n"));

console.log(`Done. Saved the ${pair.kind} keys into .env.local (values not shown).`);
