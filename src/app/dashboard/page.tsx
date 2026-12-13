import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <Suspense fallback={<div className="h-8 w-64 animate-pulse rounded bg-line" />}>
          <Greeting />
        </Suspense>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Card>
            <h2 className="font-semibold">Start a test</h2>
            <p className="mt-1 text-sm text-muted">Full mocks, subject tests and topic practice, timed like the real test.</p>
            <ButtonLink href="/tests" className="mt-4">
              Choose a test
            </ButtonLink>
          </Card>
          <Card>
            <h2 className="font-semibold">Your progress</h2>
            <p className="mt-1 text-sm text-muted">Results, weak topics and your progress chart will appear here.</p>
          </Card>
        </div>
      </div>
    </>
  );
}

async function Greeting() {
  const user = await requireUser("/dashboard");
  const first = user.fullName.split(" ")[0] || "there";
  return <h1 className="text-2xl font-bold">Welcome, {first}</h1>;
}
