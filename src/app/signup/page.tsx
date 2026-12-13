import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { GoogleButton, OrDivider } from "@/features/auth/components/GoogleButton";
import { SignUpForm } from "@/features/auth/components/forms";

export const metadata: Metadata = { title: "Sign up" };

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
