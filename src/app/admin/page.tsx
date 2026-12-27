import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { AttemptsChart } from "@/features/admin/components/AttemptsChart";
import { getAdminStats, getBookTotals, listAudit, type StatQuestion } from "@/features/admin/queries";
import { books } from "@/lib/books";
import { requireAdmin } from "@/features/auth/session";
import { formatDateTime } from "@/features/results/format";

export const metadata: Metadata = { title: "Overview" };

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-line" />}>
      <Overview />
    </Suspense>
  );
}

const LETTERS = ["A", "B", "C", "D"];

async function Overview() {
  await requireAdmin();
  const [s, audit, downloads] = await Promise.all([getAdminStats(), listAudit(20), getBookTotals()]);
  return (
    <>
      <h1 className="text-2xl font-bold">Admin overview</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Users" value={s.users} note={`${s.new_users_7d} new this week · ${s.admins} admin${s.admins === 1 ? "" : "s"}`} />
        <Stat label="Tests taken" value={s.finished} note={`${s.in_progress} in progress now`} />
        <Stat label="Active questions" value={s.active_questions} note={`${s.inactive_questions} deactivated`} />
        <Stat label="Possible wrong keys" value={s.suspicious.length} note={`questions with ${s.min_answers}+ answers`} />
      </div>

      <Card className="mt-4">
        <h2 className="font-semibold">Book downloads</h2>
        <p className="text-sm text-muted">Clicks on Download or Open since 27 December 2026. The same person clicking twice counts twice.</p>
        <table className="mt-3 w-full text-sm" data-testid="book-downloads">
          <thead>
            <tr className="border-b border-line text-left text-muted">
              <th className="py-2 font-medium">Book</th>
              <th className="py-2 text-right font-medium">Today</th>
              <th className="py-2 text-right font-medium">Last 7 days</th>
              <th className="py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {books.map((b) => {
              const n = downloads.find((d) => d.book === b.id);
              return (
                <tr key={b.id} className="border-b border-line last:border-0">
                  <td className="py-2">{b.kind}</td>
                  <td className="py-2 text-right tabular-nums">{n?.today ?? 0}</td>
                  <td className="py-2 text-right tabular-nums">{n?.last_7_days ?? 0}</td>
                  <td className="py-2 text-right font-semibold tabular-nums">{n?.total ?? 0}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Card className="mt-4">
        <h2 className="font-semibold">Tests started per day (last 30 days)</h2>
        <div className="mt-3">
          <AttemptsChart days={s.per_day} />
        </div>
      </Card>

      <Card className="mt-4">
        <h2 className="font-semibold">Check these answer keys</h2>
        <p className="text-sm text-muted">
          Fewer than 25% of students got these right, or most students chose the same wrong option. The key may be wrong.
        </p>
        <QuestionTable rows={s.suspicious} empty={`Nothing suspicious yet. Questions need ${s.min_answers} answers before they are checked.`} showPick />
      </Card>

      <Card className="mt-4">
        <h2 className="font-semibold">Hardest questions</h2>
        <QuestionTable rows={s.hardest} empty={`No question has ${s.min_answers} answers yet.`} />
      </Card>

      <Card className="mt-4">
        <h2 className="font-semibold">Recent admin changes</h2>
        {audit.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No changes yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line text-sm" data-testid="audit-log">
            {audit.map((e) => (
              <li key={e.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span>
                  <span className="font-mono text-xs">{e.action}</span> <span className="font-medium">{e.target}</span>
                </span>
                <span className="text-xs text-muted">
                  {e.admin} · {formatDateTime(e.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <Card className="py-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-2xl font-bold tabular-nums">{value.toLocaleString("en-GB")}</p>
      <p className="text-xs text-muted">{note}</p>
    </Card>
  );
}

function QuestionTable({ rows, empty, showPick = false }: { rows: StatQuestion[]; empty: string; showPick?: boolean }) {
  if (rows.length === 0) return <p className="mt-2 text-sm text-muted">{empty}</p>;
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[40rem] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-muted">
            <th className="py-2 font-medium">Question</th>
            <th className="py-2 text-right font-medium">Answers</th>
            <th className="py-2 text-right font-medium">Correct</th>
            {showPick && <th className="py-2 pl-4 font-medium">Most common wrong pick</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((q) => (
            <tr key={`${q.external_id}-${q.version}`} className="border-b border-line last:border-0">
              <td className="py-2 pr-3">
                <Link href={`/admin/questions/${q.external_id}`} className="font-medium text-brand-700 hover:underline">
                  {q.external_id}
                </Link>{" "}
                <span className="text-xs text-muted">
                  {q.subject} · {q.topic}
                </span>
                <p className="line-clamp-1 text-xs text-muted">{q.text}</p>
              </td>
              <td className="py-2 text-right tabular-nums">{q.answered}</td>
              <td className="py-2 text-right tabular-nums">{q.accuracy}%</td>
              {showPick && (
                <td className="py-2 pl-4">
                  {q.top_wrong === null ? "—" : `${LETTERS[q.top_wrong]} (${q.top_wrong_pct}%), key is ${LETTERS[q.correct_option]}`}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
