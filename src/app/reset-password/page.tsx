import type { Metadata } from "next";
import { noIndex } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { FormSkeleton } from "@/features/auth/components/FormSkeleton";
import { ResetPasswordForm } from "@/features/auth/components/forms";
import { getCurrentUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Choose a new password", robots: noIndex };

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Choose a new password">
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <ResetContent />
      </Suspense>
    </AuthShell>
  );
}

/** Only reachable through the reset email link, which logs the user in first. */
async function ResetContent() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <p className="text-sm text-muted">
        This reset link has expired or was already used.{" "}
        <Link href="/forgot-password" className="font-semibold text-brand-700 hover:underline">
          Request a new link
        </Link>
        .
      </p>
    );
  }
  return <ResetPasswordForm />;
}
