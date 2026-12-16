import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { GoogleButton, OrDivider } from "@/features/auth/components/GoogleButton";
import { SignUpForm } from "@/features/auth/components/forms";

export const metadata: Metadata = pageMetadata({
  title: "Sign up free",
  description: "Create a free Preptime account to take timed NET mock tests, practise by topic and track your progress. Free until August 2027.",
  path: "/signup",
});

export default function SignUpPage() {
  return (
    <AuthShell
      title="Create your free account"
      subtitle="Save every attempt and see exactly what to study next."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand-700 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <GoogleButton />
      <OrDivider />
      <SignUpForm />
    </AuthShell>
  );
}
