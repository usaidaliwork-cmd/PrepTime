import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { AFTER_LOGIN_PATH, GUEST_ONLY_PATHS, isProtectedPath } from "@/features/auth/paths";

/**
 * Runs before every page request:
 *  1. Refreshes the Supabase login session cookie when it is about to expire.
 *  2. Sends logged-out visitors away from protected pages (to /login), and
 *     logged-in users away from the login/sign-up pages (to the dashboard).
 *
 * This is a convenience, not the security boundary: every protected page and
 * server action checks the user again on the server.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        },
      },
    },
  );

  // Verifies the session token and refreshes it if needed. Do not remove.
  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    const [p, q] = path.split("?");
    url.pathname = p;
    url.search = q ? `?${q}` : "";
    const redirect = NextResponse.redirect(url);
    // keep any refreshed session cookies
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (!loggedIn && isProtectedPath(pathname)) {
    return redirectTo(`/login?next=${encodeURIComponent(pathname + search)}`);
  }
  if (loggedIn && GUEST_ONLY_PATHS.includes(pathname)) {
    return redirectTo(AFTER_LOGIN_PATH);
  }

  // Admin area: non-admins get a real 404 before anything renders.
  // (The admin pages and actions also check the role themselves.)
  if (loggedIn && (pathname === "/admin" || pathname.startsWith("/admin/"))) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data!.claims.sub)
      .maybeSingle();
    if (profile?.role !== "admin") {
      const notFound = NextResponse.rewrite(new URL("/_admin-not-found", request.url), { status: 404 });
      for (const cookie of response.cookies.getAll()) notFound.cookies.set(cookie);
      return notFound;
    }
  }
  return response;
}

export const config = {
  // Skip static files and images; run on every page and route handler.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|pdf)$).*)"],
};
