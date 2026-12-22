import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Icon, type IconName } from "@/components/ui/Icon";
import { requireUser } from "@/features/auth/session";
import { percent, topicStatus } from "@/features/results/analysis";
import { AccuracyBar } from "@/features/results/components/bits";
import { PracticeTopicButton } from "@/features/results/components/PracticeTopicButton";
import { ProgressChart } from "@/features/results/components/ProgressChart";
import { formatShortDate } from "@/features/results/format";
import { getTopicProgress, listFinishedAttempts, listHistory } from "@/features/results/queries";
import { CountdownCard, StreakCard, TodayCard } from "@/features/engagement/components/Cards";
import { countdownFor } from "@/features/engagement/countdown";
import { dayKey } from "@/features/engagement/days";
import { getAnsweredByDay, listCatalogueTopics } from "@/features/engagement/queries";
import { computeStreak } from "@/features/engagement/streak";
import { pickTodayTopic } from "@/features/engagement/today";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader title={<Suspense fallback="Welcome"><Greeting /></Suspense>} overlap />
      <div className="relative mx-auto -mt-14 max-w-6xl px-4 pb-12">
        <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-card border border-line bg-surface shadow-card" />}>
          <Overview />
        </Suspense>
      </div>
    </>
  );
}

async function Greeting() {
  const user = await requireUser("/dashboard");
  return `Welcome, ${user.fullName.split(" ")[0] || "there"}`;
}

const shortcuts: { href: string; label: string; icon: IconName }[] = [
  { href: "/tests", label: "Choose a test", icon: "clock" },
  { href: "/tests#practice", label: "Topic practice", icon: "target" },
  { href: "/books", label: "Books (PDF)", icon: "book" },
  { href: "/aggregate-calculator", label: "Aggregate calculator", icon: "calculator" },
];

/**
 * Two columns that fill up on their own: today's practice and scores on the
 * left; streak, countdown and weak topics on the right. On phones they become
 * one column, in the order given by the order-* classes.
 */
async function Overview() {
  const user = await requireUser("/dashboard");
  const today = dayKey(new Date());
  const [answered, progress, catalogue, finished, recent] = await Promise.all([
    getAnsweredByDay(today),
    getTopicProgress(),
    listCatalogueTopics(),
    listFinishedAttempts(30),
    listHistory(1, 5),
  ]);
  const streak = computeStreak(answered, today);
  const pick = pickTodayTopic(
    catalogue,
    progress.topics.map((t) => ({
      topicId: t.topicId,
      attempted: t.stat.attempted,
      accuracy: percent(t.stat.correct, t.stat.attempted),
      weak: topicStatus(t.stat.attempted, t.stat.correct) === "weak",
    })),
  );

  const weak = progress.topics
    .map((t) => ({ ...t, accuracy: percent(t.stat.correct, t.stat.attempted), status: topicStatus(t.stat.attempted, t.stat.correct) }))
    .filter((t) => t.status === "weak")
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);

  const points = finished
    .filter((a) => a.percentage !== null)
    .map((a) => ({ id: a.id, label: a.name, date: formatShortDate(a.started_at), value: Math.round(a.percentage!) }));

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:items-start">
      <div className="contents lg:flex lg:flex-col lg:gap-4">
        <div className="order-1">
          <TodayCard pick={pick} streak={streak} />
        </div>
        <nav aria-label="Shortcuts" className="order-3">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {shortcuts.map((s) => (
              <li key={s.label}>
                <Link
                  href={s.href}
                  className="flex h-full flex-col gap-3 rounded-card border border-line bg-surface p-4 text-sm font-semibold shadow-card transition hover:border-brand-600 hover:text-brand-800"
                >
                  <Icon name={s.icon} className="size-6 text-brand-700" />
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Card className="order-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Your scores</h2>
          <Link href="/history" className="text-sm font-semibold text-brand-700 hover:underline">
            History
          </Link>
        </div>
        {points.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Finish your first test and your progress chart will start here.</p>
        ) : (
          <div className="mt-3">
            <ProgressChart points={points} />
          </div>
        )}
      </Card>
      </div>

      <div className="contents lg:flex lg:flex-col lg:gap-4">
        <div className="order-2">
          <StreakCard streak={streak} />
        </div>
        <div className="order-4">
          <CountdownCard countdown={countdownFor(user.netDate, today)} today={today} />
        </div>
        <Card className="order-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Weak topics</h2>
          <Link href="/progress" className="text-sm font-semibold text-brand-700 hover:underline">
            All topics
          </Link>
        </div>
        {weak.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            {progress.topics.length === 0
              ? "Your weak topics will show here after a few tests."
              : "No weak topics right now (5+ questions below 60%). Keep practising!"}
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {weak.map((t) => (
              <li key={t.topicId}>
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{t.topic}</span>
                    <span className="text-xs text-muted">
                      {t.subject} · {t.stat.attempted} answered
                    </span>
                  </span>
                  <PracticeTopicButton topicId={t.topicId} label="Practice" />
                </div>
                <AccuracyBar value={t.accuracy} className="mt-1 text-xs" />
              </li>
            ))}
          </ul>
        )}
        </Card>
        <Card className="order-7">
        <h2 className="text-lg font-semibold">Recent tests</h2>
        {recent.rows.length === 0 ? (
          <p className="mt-1 text-sm text-muted">No tests yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line text-sm">
            {recent.rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{r.name}</span>
                  <span className="text-xs text-muted">{formatShortDate(r.started_at)}</span>
                </span>
                {r.status === "in_progress" ? (
                  <Link href={`/tests/attempt/${r.id}`} className="font-semibold text-warning hover:underline">
                    Resume
                  </Link>
                ) : (
                  <Link href={`/results/${r.id}`} className="font-semibold whitespace-nowrap text-brand-700 hover:underline">
                    {r.percentage}%
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
        </Card>
      </div>
    </div>
  );
}
