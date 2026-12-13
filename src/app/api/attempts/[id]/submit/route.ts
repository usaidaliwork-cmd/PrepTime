import type { NextRequest } from "next/server";
import { engineErrorCode } from "@/features/tests/errors";
import { uuidSchema } from "@/features/tests/schemas";
import { isJson, isSameOrigin, json } from "@/lib/http";
import { allowMe } from "@/lib/rateLimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Finish a test. Grading happens in the database (submit_attempt). Safe to call twice. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/attempts/[id]/submit">) {
  if (!isSameOrigin(request) || !isJson(request)) return json({ ok: false, error: "forbidden" }, 403);
  const { id } = await ctx.params;
  if (!uuidSchema.safeParse(id).success) return json({ ok: false, error: "not_found" }, 404);

  if (!(await allowMe("submit"))) return json({ ok: false, error: "rate_limited" }, 429);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("submit_attempt", { p_attempt_id: id });
  if (error) {
    const code = engineErrorCode(error.message);
    // 42501 = permission denied: logged-out visitors may not call these functions at all
    if (code === "not_authenticated" || error.code === "42501") return json({ ok: false, error: "not_authenticated" }, 401);
    if (code === "attempt_not_found") return json({ ok: false, error: code }, 404);
    return json({ ok: false, error: "server_error" }, 500);
  }
  return json({ ok: true, status: data });
}
