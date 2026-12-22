import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/features/auth/session";
import { formatDateTime } from "@/features/results/format";
import { listHistory } from "@/features/results/queries";

export const metadata: Metadata = { title: "History" };

const PAGE_SIZE = 20;

export default function HistoryPage({ searchParams }: PageProps<"/history">) {
  return (
    <>
      <PageHeader title="Your tests" width="max-w-5xl">Every test you have taken, newest first.</PageHeader>
    <div className="mx-auto max-w-5xl px-4 pb-12">
      <Suspense fallback={<div className="mt-6 h-72 animate-pulse rounded-card bg-line" />}>
        <History searchParams={searchParams} />
      </Suspense>
    </div>
    </>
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
      <Card className="mt-6 overflow-hidden p-0 sm:p-0">
        <ul className="divide-y divide-line">
          {rows.map((r) => {
            const running = r.status === "in_progress";
            return (
              <li key={r.id} data-testid="history-row">
                <Link
                  href={running ? `/tests/attempt/${r.id}` : `/results/${r.id}`}
                  className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-4 transition-colors hover:bg-brand-50/60 sm:grid-cols-[1fr_11rem_10rem_7rem] sm:px-6"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">{r.name}</span>
                    <span className="text-sm text-muted">
                      {r.code}
                      {r.total ? ` · ${r.total} questions` : ""}
                      {r.status === "expired" ? " · time ran out" : ""}
                    </span>
                  </span>
                  <span className="order-last text-sm text-muted sm:order-none">{formatDateTime(r.started_at)}</span>
                  {running ? (
                    <span className="text-right font-semibold text-warning">In progress</span>
                  ) : (
                    <span className="text-right whitespace-nowrap tabular-nums sm:text-left">
                      <span className="text-xl font-bold">{r.percentage}%</span>{" "}
                      <span className="text-sm text-muted">
                        {r.score} / {r.max_score}
                      </span>
                    </span>
                  )}
                  <span className="order-last justify-self-end text-sm font-semibold whitespace-nowrap text-brand-700 group-hover:underline">{running ? "Resume" : "View result"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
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
