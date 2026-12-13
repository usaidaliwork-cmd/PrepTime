import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getPublicEnv } from "@/lib/env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Acts as the logged-in user (their session cookie), so RLS still applies.
 * For the service-role client (bypasses RLS) see ./admin.ts.
 */
export async function createSupabaseServerClient() {
  const env = getPublicEnv();
  // Mark this as request-time work. Supabase reads the clock (Date.now) to check
  // the session's expiry, which Next.js must not run while prefetching.
  await connection();
  const cookieStore = await cookies();

  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // Session refresh will be handled by the request proxy in Phase 4.
        }
      },
    },
  });
}
