import type { Metadata } from "next";
import { noIndex } from "@/lib/seo";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/AuthShell";

export const metadata: Metadata = { title: "Link problem", robots: noIndex };

export default function AuthErrorPage() {
  return (
    <AuthShell title="That link didn't work">
      <div className="space-y-3 text-sm text-muted">
        <p>The link may have expired, already been used, or been opened in a different browser.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            To verify your email, <Link href="/login" className="font-semibold text-brand-700 hover:underline">log in</Link>{" "}
            and request a new verification link.
          </li>
          <li>
            To reset your password,{" "}
            <Link href="/forgot-password" className="font-semibold text-brand-700 hover:underline">request a new reset link</Link>.
          </li>
          <li>
            For Google sign-in, <Link href="/login" className="font-semibold text-brand-700 hover:underline">try again</Link>.
          </li>
        </ul>
      </div>
    </AuthShell>
  );
}
