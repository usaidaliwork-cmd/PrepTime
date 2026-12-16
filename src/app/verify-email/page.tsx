import type { Metadata } from "next";
import { noIndex } from "@/lib/seo";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { ResendVerificationForm } from "@/features/auth/components/forms";

export const metadata: Metadata = { title: "Verify your email", robots: noIndex };

export default function VerifyEmailPage() {
  return (
    <AuthShell
      title="Check your email"
      subtitle="We've sent you a link to verify your email address."
      footer={
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          Back to log in
        </Link>
      }
    >
      <div className="space-y-3 text-sm text-muted">
        <p>
          Open the email and tap <strong className="text-ink">Confirm your email</strong>. You need a verified email
          before you can take tests.
        </p>
        <p>Can&apos;t find it? Check your spam or promotions folder. The link expires in 24 hours.</p>
      </div>
      <div className="mt-5">
        <ResendVerificationForm />
      </div>
    </AuthShell>
  );
}
