import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/features/auth/session";
import { getOwnAttempt } from "@/features/tests/queries";

export const metadata: Metadata = { title: "Result" };

/*
 * A short result summary. The full result page (topic and subtopic breakdown,
 * time analysis, review with solutions) is built in Phase 6.
 */
export default function ResultPage({ params }: PageProps<"/results/[id]">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-line" />}>
        <Result params={params} />
      </Suspense>
    </div>
  );
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m} min ${s} s` : `${s} s`;
}

async function Result({ params }: { params: PageProps<"/results/[id]">["params"] }) {
  const { id } = await params;
  await requireUser(`/results/${id}`);
  const attempt = await getOwnAttempt(id);
  if (!attempt) notFound();
  if (attempt.status === "in_progress") redirect(`/tests/attempt/${id}`);
  const r = attempt.result_summary;
  if (!r) notFound();

  return (
    <>
      <p className="text-sm text-muted">
        {attempt.name} · {attempt.code} ·{" "}
        {attempt.status === "expired" ? "finished when time ran out" : "submitted"}
      </p>
      <Card tone="brand" className="mt-3">
        <p className="text-sm opacity-90">Your score</p>
        <p className="mt-1 text-4xl font-bold" data-testid="score">
          {r.score} <span className="text-2xl font-semibold opacity-80">/ {r.max_score}</span>
        </p>
        <p className="mt-1 text-lg">{r.percentage}%</p>
      </Card>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <Card>
          <p className="text-2xl font-bold text-success">{r.correct}</p>
          <p className="text-sm text-muted">Correct</p>
        </Card>
        <Card>
          <p className="text-2xl font-bold text-danger">{r.wrong}</p>
          <p className="text-sm text-muted">Wrong</p>
        </Card>
        <Card>
          <p className="text-2xl font-bold text-muted">{r.unanswered}</p>
          <p className="text-sm text-muted">Unanswered</p>
        </Card>
      </div>

      {r.sections.length > 0 && (
        <Card className="mt-4 overflow-x-auto">
          <h2 className="font-semibold">By section</h2>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="py-2 font-medium">Section</th>
                <th className="py-2 text-right font-medium">Score</th>
                <th className="py-2 text-right font-medium">Correct</th>
                <th className="py-2 text-right font-medium">Wrong</th>
                <th className="py-2 text-right font-medium">Unanswered</th>
              </tr>
            </thead>
            <tbody>
              {r.sections.map((s) => (
                <tr key={s.index} className="border-b border-line last:border-0">
                  <td className="py-2">{s.name}</td>
                  <td className="py-2 text-right font-semibold">
                    {s.score} / {s.max_score}
                  </td>
                  <td className="py-2 text-right text-success">{s.correct}</td>
                  <td className="py-2 text-right text-danger">{s.wrong}</td>
                  <td className="py-2 text-right text-muted">{s.unanswered}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-muted">
            Time spent: {formatDuration(r.time_spent_seconds)} · average {formatDuration(r.avg_time_seconds)} per question
          </p>
        </Card>
      )}

      <p className="mt-4 text-sm text-muted">
        Topic-by-topic analysis and a full review with solutions are coming in the next update.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/tests">Take another test</ButtonLink>
        <Link href="/dashboard" className="self-center text-sm font-semibold text-brand-700 hover:underline">
          Back to dashboard
        </Link>
      </div>
    </>
  );
}
