"use server";

import { TOO_MANY, allowVisitor } from "@/lib/rateLimit";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AFTER_LOGIN_PATH, safeNextPath } from "./paths";
import {
  changePasswordSchema,
  deleteAccountSchema,
  emailOnlySchema,
  fieldErrorsOf,
  formToObject,
  loginSchema,
  newPasswordSchema,
  profileSchema,
  signUpSchema,
  type FormState,
} from "./schemas";
import { getCurrentUser, requireUser } from "./session";

/*
 * Every action validates its input with Zod on the server and re-checks who
 * the user is. Messages never reveal whether an email address has an account.
 */

function siteUrl(path: string) {
  return new URL(path, getPublicEnv().NEXT_PUBLIC_SITE_URL).toString();
}

/** Friendly text for Supabase Auth errors (never the raw technical message). */
function authErrorMessage(code: string | undefined, fallback: string): string {
  switch (code) {
    case "invalid_credentials":
      return "Email or password is incorrect.";
    case "email_not_confirmed":
      return "Please verify your email first. Check your inbox for the link, or send a new one below.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "weak_password":
      return "That password is too weak. Try a longer one.";
    case "same_password":
      return "Your new password must be different from the old one.";
    default:
      return fallback;
  }
}

// ---------- Sign up ----------
export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = signUpSchema.safeParse(raw);
  const values = { fullName: raw.fullName ?? "", email: raw.email ?? "" };
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };
  if (!(await allowVisitor("signup", parsed.data.email))) return { message: TOO_MANY, values };

  const supabase = await createSupabaseServerClient();
  // Admin switch (Settings). It closes this form; Supabase Auth has its own switch for a full stop.
  const { data: flag } = await supabase.from("settings").select("value").eq("key", "signups_enabled").maybeSingle();
  if (flag?.value === false) return { message: "New sign-ups are closed for now. Please try again later.", values };

  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: siteUrl(`/auth/callback?next=${AFTER_LOGIN_PATH}`),
      data: { full_name: parsed.data.fullName },
    },
  });
  if (error) return { message: authErrorMessage(error.code, "Could not create your account. Please try again."), values };

  // Same screen whether or not the email was already registered (no account enumeration).
  redirect("/verify-email?sent=1");
}

// ---------- Log in ----------
export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = loginSchema.safeParse(raw);
  const values = { email: raw.email ?? "" };
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };
  if (!(await allowVisitor("login", parsed.data.email))) return { message: TOO_MANY, values };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return {
      message: authErrorMessage(error.code, "Could not log you in. Please try again."),
      values: { ...values, unverified: error.code === "email_not_confirmed" ? "1" : "" },
    };
  }
  redirect(safeNextPath(raw.next));
}

// ---------- Google ----------
export async function googleSignInAction(formData: FormData): Promise<void> {
  const next = safeNextPath(formData.get("next"));
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: siteUrl(`/auth/callback?next=${encodeURIComponent(next)}`) },
  });
  if (error || !data.url) redirect("/auth/error?reason=google");
  redirect(data.url);
}

// ---------- Resend verification email ----------
export async function resendVerificationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = emailOnlySchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  if (!(await allowVisitor("verify", parsed.data.email))) return { message: TOO_MANY };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: siteUrl(`/auth/callback?next=${AFTER_LOGIN_PATH}`) },
  });
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { message: authErrorMessage(error.code, "") };
  }
  return { ok: true, message: "If that address has an unverified account, we've sent a new link." };
}

// ---------- Forgot password ----------
export async function forgotPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = emailOnlySchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values: { email: raw.email ?? "" } };
  if (!(await allowVisitor("reset", parsed.data.email))) return { message: TOO_MANY, values: { email: raw.email ?? "" } };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: siteUrl("/auth/callback?next=/reset-password"),
  });
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { message: authErrorMessage(error.code, "") };
  }
  return {
    ok: true,
    message: "If an account exists for that email, we've sent a link to reset your password. It expires in 1 hour.",
  };
}

// ---------- Set a new password (after the reset email link) ----------
export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { message: "Your reset link has expired. Please request a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { message: authErrorMessage(error.code, "Could not update your password. Please try again.") };
  redirect(`${AFTER_LOGIN_PATH}?notice=password-updated`);
}

// ---------- Log out ----------
export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/");
}

// ---------- Settings: name ----------
export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
  const raw = formToObject(formData);
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values: { fullName: raw.fullName ?? "" } };
  const supabase = await createSupabaseServerClient();
  // Goes through RLS: a user can only update their own name.
  const { error } = await supabase.from("profiles").update({ full_name: parsed.data.fullName }).eq("id", user.id);
  if (error) return { message: "Could not save your name. Please try again." };
  return { ok: true, message: "Saved.", values: { fullName: parsed.data.fullName } };
}

// ---------- Settings: password ----------
export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
  const parsed = changePasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  {
    // limits guessing the current password: 10 tries per 15 minutes per account
    const limiter = await createSupabaseServerClient();
    const { data: allowed } = await limiter.rpc("rate_limit_me", { p_action: "account" });
    if (allowed === false) return { message: TOO_MANY };
  }

  if (user.hasPassword) {
    // Check the current password with a separate, throwaway client so the
    // real session is not replaced.
    if (!parsed.data.currentPassword) return { fieldErrors: { currentPassword: "Enter your current password." } };
    const env = getPublicEnv();
    const checker = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: checkError } = await checker.auth.signInWithPassword({
      email: user.email,
      password: parsed.data.currentPassword,
    });
    if (checkError) {
      return checkError.code === "invalid_credentials"
        ? { fieldErrors: { currentPassword: "That isn't your current password." } }
        : { message: authErrorMessage(checkError.code, "Could not check your password. Please try again.") };
    }
    await checker.auth.signOut({ scope: "local" });
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { message: authErrorMessage(error.code, "Could not change your password. Please try again.") };
  return { ok: true, message: "Password changed." };
}

// ---------- Settings: delete account ----------
export async function deleteAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const parsed = deleteAccountSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };

  // Deleting the auth user removes the profile, attempts, answers and stats
  // (they all cascade from it in the database).
  const admin = createSupabaseAdminClient();
  const { error } = await admin.auth.admin.deleteUser(current.id);
  if (error) return { message: "Could not delete your account. Please try again or contact us." };

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/?notice=account-deleted");
}
