import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/features/auth/session";
import { ExamScreen } from "@/features/tests/components/ExamScreen";
import { getAttemptForExam } from "@/features/tests/queries";

export const metadata: Metadata = { title: "Test in progress", robots: { index: false } };

export default function AttemptPage({ params }: PageProps<"/tests/attempt/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Attempt params={params} />
    </Suspense>
  );
}

async function Attempt({ params }: { params: PageProps<"/tests/attempt/[id]">["params"] }) {
  const { id } = await params;
  await requireUser(`/tests/attempt/${id}`);
  const result = await getAttemptForExam(id);
  if (result.kind === "not-found") notFound();
  if (result.kind === "error") throw new Error("Could not load the test");
  // finished (submitted, or time ran out): show the result instead
  if (result.attempt.status !== "in_progress") redirect(`/results/${id}`);
  return <ExamScreen attempt={result.attempt} />;
}

function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white" role="status">
      <p className="font-semibold text-exam-border">Loading your test…</p>
    </div>
  );
}
