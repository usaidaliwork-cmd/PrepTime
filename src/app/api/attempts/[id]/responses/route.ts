import type { NextRequest } from "next/server";
import { engineErrorCode } from "@/features/tests/errors";
import { saveRequestSchema, uuidSchema } from "@/features/tests/schemas";
import { isJson, isSameOrigin, json, readJson } from "@/lib/http";
import { allowMe } from "@/lib/rateLimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Save answers in the background (the exam screen's save queue calls this).
 * The database function checks the student owns the attempt and that time is
 * not up; this route checks the request comes from our site and is well-formed.
 */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/attempts/[id]/responses">) {
  if (!isSameOrigin(request) || !isJson(request)) return json({ ok: false, error: "forbidden" }, 403);
  const { id } = await ctx.params;
  if (!uuidSchema.safeParse(id).success) return json({ ok: false, error: "not_found" }, 404);

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return json({ ok: false, error: "invalid_input" }, 400);
  }
  const parsed = saveRequestSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, error: "invalid_input" }, 400);

  // the save queue retries later on 429, so no answer is lost
  if (!(await allowMe("save"))) return json({ ok: false, error: "rate_limited" }, 429);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("save_responses", { p_attempt_id: id, p_items: parsed.data.items });
  if (error) {
    const code = engineErrorCode(error.message);
    // 42501 = permission denied: logged-out visitors may not call these functions at all
    if (code === "not_authenticated" || error.code === "42501") return json({ ok: false, error: "not_authenticated" }, 401);
    if (code === "attempt_not_found") return json({ ok: false, error: code }, 404);
    if (code === "invalid_input") return json({ ok: false, error: code }, 400);
    return json({ ok: false, error: "server_error" }, 500);
  }
  const result = data as { ok: boolean; closed?: boolean };
  return result.ok ? json({ ok: true }) : json({ ok: false, closed: true }, 409);
}
