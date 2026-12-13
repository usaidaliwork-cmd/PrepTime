/** Route lists and safe-redirect helper, shared by the proxy, pages and actions. */

/** Pages that need a logged-in user. The proxy sends visitors to /login first. */
export const PROTECTED_PREFIXES = ["/dashboard", "/settings", "/admin", "/tests", "/results", "/history", "/progress"];

/** Pages only for logged-out visitors. Logged-in users go to the dashboard. */
export const GUEST_ONLY_PATHS = ["/login", "/signup", "/forgot-password"];

export const AFTER_LOGIN_PATH = "/dashboard";

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Only allow redirects to our own pages (prevents "open redirect" attacks where a
 * link like /login?next=https://evil.example sends users to another site).
 */
export function safeNextPath(next: unknown, fallback: string = AFTER_LOGIN_PATH): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\\]/.test(next)) return fallback;
  try {
    const url = new URL(next, "http://local.invalid");
    if (url.origin !== "http://local.invalid") return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}
