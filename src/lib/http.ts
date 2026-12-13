/**
 * Helpers for our own JSON API routes.
 *
 * isSameOrigin blocks cross-site requests (CSRF): a browser always sends an
 * Origin header with POST requests, and it must be this site. Together with
 * requiring a JSON body (which another site cannot send without our
 * permission) and the login cookie being SameSite=Lax, other websites cannot
 * make a student's browser save or submit answers.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function isJson(request: Request): boolean {
  return (request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json");
}

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Read a JSON body, refusing anything larger than `maxBytes`. */
export async function readJson(request: Request, maxBytes = 64_000): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) throw new Error("too large");
  return JSON.parse(text);
}
