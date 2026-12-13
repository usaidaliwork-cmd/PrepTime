import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { clientIpFrom, isLocalHost, isLoopback } from "./clientIp";

/**
 * Rate limits for the logged-out actions (login, sign-up, password reset,
 * resending the verification email). Counted in the database, so they hold
 * across every server instance. Emails are only stored as hashes.
 *
 * Every limit is checked BEFORE Supabase Auth is called.
 */
const LIMITS = {
  login: { ip: [30, 300], email: [10, 900] },
  signup: { ip: [10, 3600], email: [3, 3600] },
  reset: { ip: [10, 3600], email: [3, 3600] },
  verify: { ip: [10, 3600], email: [3, 3600] },
} as const;

export type LimitedAction = keyof typeof LIMITS;

export const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";

const hash = (s: string) => createHash("sha256").update(s.trim().toLowerCase()).digest("hex").slice(0, 32);

/** true = allowed. If the check itself fails, the request is allowed (the site stays usable) and the error is logged. */
export async function allowVisitor(action: LimitedAction, email?: string): Promise<boolean> {
  const h = await headers();
  const ip = clientIpFrom(h);
  const db = createSupabaseAdminClient();
  const checks: [string, number, number][] = [];
  // Requests from this computer to this computer (development and the automated tests) skip the
  // per-address limit. Public traffic is never addressed to localhost, so it cannot use this.
  if (!(isLoopback(ip) && isLocalHost(h.get("host")))) checks.push([`${action}:ip:${ip}`, ...LIMITS[action].ip]);
  if (email) checks.push([`${action}:email:${hash(email)}`, ...LIMITS[action].email]);
  try {
    const results = await Promise.all(
      checks.map(([key, max, win]) => db.rpc("rate_limit_hit", { p_key: key, p_max: max, p_window_seconds: win })),
    );
    for (const r of results) if (r.error) throw r.error;
    return results.every((r) => r.data === true);
  } catch (e) {
    console.error("rate limit check failed", (e as Error).message);
    return true;
  }
}

/**
 * Limits for logged-in students (saving answers, submitting, starting tests,
 * password changes). The database fixes the numbers and always uses the
 * caller's own account. true = allowed; a failed check allows the request.
 */
export async function allowMe(action: "save" | "submit" | "start" | "account"): Promise<boolean> {
  const { createSupabaseServerClient } = await import("@/lib/supabase/server");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("rate_limit_me", { p_action: action });
  if (error) return true; // e.g. logged out: the real call that follows refuses it anyway
  return data !== false;
}
