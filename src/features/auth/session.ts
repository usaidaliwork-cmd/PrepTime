import "server-only";
import { notFound, redirect } from "next/navigation";
import { isDayKey } from "@/features/engagement/days";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * The Data Access Layer for "who is logged in". Every protected page and every
 * server action calls one of these; hiding a button is never the protection.
 */

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: "student" | "admin";
  emailVerified: boolean;
  /** true if the user can sign in with a password (not Google-only) */
  hasPassword: boolean;
  /** the NET date the student chose ("YYYY-MM-DD", Pakistan time), or null */
  netDate: string | null;
};

/** The logged-in user, or null. Asks Supabase Auth, so the answer is authoritative. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const user = data.user;

  // Profile is read through RLS (a user can only read their own row).
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  const providers = (user.app_metadata?.providers as string[] | undefined) ?? [user.app_metadata?.provider];
  return {
    id: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name ?? "",
    role: profile?.role === "admin" ? "admin" : "student",
    emailVerified: Boolean(user.email_confirmed_at),
    hasPassword: providers.includes("email"),
    netDate: isDayKey(user.user_metadata?.net_date) ? user.user_metadata.net_date : null,
  };
}

/** For pages and actions that need a logged-in user with a verified email. */
export async function requireUser(nextPath?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  if (!user.emailVerified) redirect("/verify-email");
  return user;
}

/** For admin pages and actions. Non-admins get a plain "not found" page. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") notFound();
  return user;
}
