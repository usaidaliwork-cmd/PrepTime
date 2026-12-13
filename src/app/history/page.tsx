import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/features/auth/session";
import { formatDateTime } from "@/features/results/format";
import { listHistory } from "@/features/results/queries";

export const metadata: Metadata = { title: "History" };

const PAGE_SIZE = 20;

export default function HistoryPage({ searchParams }: PageProps<"/history">) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold">Your tests</h1>
      <p className="mt-1 text-muted">Every test you have taken, newest first.</p>
      <Suspense fallback={<div className="mt-6 h-72 animate-pulse rounded-card bg-line" />}>
        <History searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function History({ searchParams }: { searchParams: PageProps<"/history">["searchParams"] }) {
  await requireUser("/history");
  const sp = await searchParams;
  const requested = Number(Array.isArray(sp.page) ? sp.page[0] : sp.page);
  const page = Number.isInteger(requested) && requested > 0 && requested < 10_000 ? requested : 1;
  const { rows, total } = await listHistory(page, PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (total === 0) {
    return (
      <Card className="mt-6 text-center">
        <p className="font-semibold">No tests yet</p>
        <p className="mt-1 text-sm text-muted">Your results will be listed here after your first test.</p>
        <ButtonLink href="/tests" className="mt-4">
          Take your first test
        </ButtonLink>
      </Card>
    );
  }

  return (
    <>
      <Card className="mt-6 overflow-x-auto p-0">
        <table className="w-full min-w-[34rem] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-muted">
              <th className="px-4 py-3 font-medium">Test</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 text-right font-medium">Score</th>
              <th className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const running = r.status === "in_progress";
              return (
                <tr key={r.id} className="border-b border-line last:border-0" data-testid="history-row">
                  <td className="px-4 py-3">
                    <p className="font-medium">{r.name}</p>
                    <p className="text-xs text-muted">
                      {r.code}
                      {r.total ? ` · ${r.total} questions` : ""}
                      {r.status === "expired" ? " · time ran out" : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDateTime(r.started_at)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {running ? (
                      <span className="text-warning">In progress</span>
                    ) : (
                      <>
                        <span className="font-semibold tabular-nums">
                          {r.score} / {r.max_score}
                        </span>
                        <span className="ml-2 text-muted tabular-nums">{r.percentage}%</span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={running ? `/tests/attempt/${r.id}` : `/results/${r.id}`} className="font-semibold whitespace-nowrap text-brand-700 hover:underline">
                      {running ? "Resume" : "View result"}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pages">
          {page > 1 ? (
            <Link href={`/history?page=${page - 1}`} className="font-semibold text-brand-700 hover:underline">
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Page {Math.min(page, pages)} of {pages}
          </span>
          {page < pages ? (
            <Link href={`/history?page=${page + 1}`} className="font-semibold text-brand-700 hover:underline">
              Older →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
