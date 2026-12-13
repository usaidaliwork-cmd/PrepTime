import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/features/auth/paths";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Where Supabase sends people back after Google sign-in, or after clicking an
 * email link (verify email / reset password), with a one-time `code`.
 * We swap the code for a login session, then continue to `next`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  const reason = searchParams.get("error_code") ?? "link";
  return NextResponse.redirect(new URL(`/auth/error?reason=${encodeURIComponent(reason.slice(0, 40))}`, origin));
}
