"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage } from "@/components/ui/FormMessage";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { TextField } from "@/components/ui/TextField";
import {
  changePasswordAction,
  deleteAccountAction,
  forgotPasswordAction,
  loginAction,
  resendVerificationAction,
  resetPasswordAction,
  signUpAction,
  updateProfileAction,
} from "../actions";
import type { FormState } from "../schemas";

const initial: FormState = {};

export function SignUpForm() {
  const [state, action] = useActionState(signUpAction, initial);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage message={state.message} ok={state.ok} />
      <TextField label="Full name" name="fullName" autoComplete="name" defaultValue={state.values?.fullName} error={e.fullName} required />
      <TextField label="Email" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={state.values?.email} error={e.email} required />
      <TextField label="Password" name="password" type="password" autoComplete="new-password" error={e.password} hint="At least 8 characters, with a letter and a number." required />
      <TextField label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" error={e.confirmPassword} required />
      <SubmitButton className="w-full" pendingText="Creating account…">Create account</SubmitButton>
      <p className="text-xs text-muted">
        By signing up you agree to our <Link href="/terms" className="underline">Terms</Link> and{" "}
        <Link href="/privacy" className="underline">Privacy Policy</Link>.
      </p>
    </form>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, initial);
  const e = state.fieldErrors ?? {};
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4" noValidate>
        <FormMessage message={state.message} ok={state.ok} />
        <input type="hidden" name="next" value={next ?? ""} />
        <TextField label="Email" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={state.values?.email} error={e.email} required />
        <div>
          <TextField label="Password" name="password" type="password" autoComplete="current-password" error={e.password} required />
          <Link href="/forgot-password" className="mt-1 inline-block text-sm font-medium text-brand-700 hover:underline">
            Forgot password?
          </Link>
        </div>
        <SubmitButton className="w-full" pendingText="Logging in…">Log in</SubmitButton>
      </form>
      {state.values?.unverified ? <ResendVerificationForm email={state.values.email} /> : null}
    </div>
  );
}

export function ResendVerificationForm({ email }: { email?: string }) {
  const [state, action] = useActionState(resendVerificationAction, initial);
  return (
    <form action={action} className="space-y-3 border-t border-line pt-4">
      <FormMessage message={state.message} ok={state.ok} />
      <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={email} error={state.fieldErrors?.email} id="resend-email" />
      <SubmitButton variant="secondary" className="w-full" pendingText="Sending…">Send a new verification link</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, initial);
  if (state.ok) return <FormMessage message={state.message} ok />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage message={state.message} ok={state.ok} />
      <TextField label="Email" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={state.values?.email} error={state.fieldErrors?.email} required />
      <SubmitButton className="w-full" pendingText="Sending…">Send reset link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPasswordAction, initial);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage message={state.message} ok={state.ok} />
      <TextField label="New password" name="password" type="password" autoComplete="new-password" error={e.password} hint="At least 8 characters, with a letter and a number." required />
      <TextField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" error={e.confirmPassword} required />
      <SubmitButton className="w-full" pendingText="Saving…">Save new password</SubmitButton>
    </form>
  );
}

export function ProfileForm({ fullName }: { fullName: string }) {
  const [state, action] = useActionState(updateProfileAction, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage message={state.message} ok={state.ok} />
      <TextField label="Full name" name="fullName" autoComplete="name" defaultValue={state.values?.fullName ?? fullName} error={state.fieldErrors?.fullName} required />
      <SubmitButton pendingText="Saving…">Save name</SubmitButton>
    </form>
  );
}

export function ChangePasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action] = useActionState(changePasswordAction, initial);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate key={state.ok ? "done" : "form"}>
      <FormMessage message={state.message} ok={state.ok} />
      {hasPassword ? (
        <TextField label="Current password" name="currentPassword" type="password" autoComplete="current-password" error={e.currentPassword} required />
      ) : (
        <p className="text-sm text-muted">You signed up with Google. You can add a password to also log in with email.</p>
      )}
      <TextField label="New password" name="password" type="password" autoComplete="new-password" error={e.password} hint="At least 8 characters, with a letter and a number." required />
      <TextField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" error={e.confirmPassword} required />
      <SubmitButton pendingText="Saving…">{hasPassword ? "Change password" : "Set password"}</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteAccountAction, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage message={state.message} ok={state.ok} />
      <p className="text-sm text-muted">
        This permanently deletes your account, all your test attempts, results and progress. It cannot be undone.
      </p>
      <TextField label="Type DELETE to confirm" name="confirm" autoComplete="off" autoCapitalize="characters" error={state.fieldErrors?.confirm} required />
      <SubmitButton variant="danger" pendingText="Deleting…">Delete my account</SubmitButton>
    </form>
  );
}
