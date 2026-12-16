import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { GoogleButton, OrDivider } from "@/features/auth/components/GoogleButton";
import { LoginForm } from "@/features/auth/components/forms";
import { FormSkeleton } from "@/features/auth/components/FormSkeleton";
import { safeNextPath } from "@/features/auth/paths";

export const metadata: Metadata = { title: "Log in", alternates: { canonical: "/login" } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to continue your practice."
      footer={
        <>
          New here?{" "}
          <Link href="/signup" className="font-semibold text-brand-700 hover:underline">
            Create a free account
          </Link>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function LoginContent({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? safeNextPath(sp.next) : undefined;
  return (
    <>
      <GoogleButton next={next} />
      <OrDivider />
      <LoginForm next={next} />
    </>
  );
}
