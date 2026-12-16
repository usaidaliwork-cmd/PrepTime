import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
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
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Suspense fallback={<div className="h-8 w-64 animate-pulse rounded bg-line" />}>
        <Greeting />
      </Suspense>
      <Suspense fallback={<div className="mt-6 h-56 animate-pulse rounded-card bg-line" />}>
        <DailyHabit />
      </Suspense>
      <Suspense fallback={<div className="mt-6 h-80 animate-pulse rounded-card bg-line" />}>
        <Overview />
      </Suspense>
    </div>
  );
}

async function Greeting() {
  const user = await requireUser("/dashboard");
  const first = user.fullName.split(" ")[0] || "there";
  return <h1 className="text-2xl font-bold">Welcome, {first}</h1>;
}

/** Today’s practice, the streak and the NET countdown. */
async function DailyHabit() {
  const user = await requireUser("/dashboard");
  const today = dayKey(new Date());
  const [answered, progress, catalogue] = await Promise.all([getAnsweredByDay(today), getTopicProgress(), listCatalogueTopics()]);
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
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <div className="md:col-span-2 lg:col-span-1">
        <TodayCard pick={pick} streak={streak} />
      </div>
      <StreakCard streak={streak} />
      <CountdownCard countdown={countdownFor(user.netDate, today)} today={today} />
    </div>
  );
}

async function Overview() {
  await requireUser("/dashboard");
  const [finished, recent, progress] = await Promise.all([listFinishedAttempts(30), listHistory(1, 5), getTopicProgress()]);

  const weak = progress.topics
    .map((t) => ({ ...t, accuracy: percent(t.stat.correct, t.stat.attempted), status: topicStatus(t.stat.attempted, t.stat.correct) }))
    .filter((t) => t.status === "weak")
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);

  const points = finished
    .filter((a) => a.percentage !== null)
    .map((a) => ({ id: a.id, label: a.name, date: formatShortDate(a.started_at), value: Math.round(a.percentage!) }));

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      <Card className="lg:row-span-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold">Your scores</h2>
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

        <h3 className="mt-6 text-sm font-semibold">Recent tests</h3>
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

      <Card>
        <h2 className="font-semibold">Start a test</h2>
        <p className="mt-1 text-sm text-muted">Full mocks, subject tests and topic practice, timed like the real test.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ButtonLink href="/tests">Choose a test</ButtonLink>
          <Link href="/aggregate-calculator" className="text-sm font-semibold text-brand-700 hover:underline">
            Aggregate calculator
          </Link>
          <Link href="/study-guide" className="text-sm font-semibold text-brand-700 hover:underline">
            Formula guide (PDF)
          </Link>
        </div>
      </Card>

      <Card>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold">Weak topics</h2>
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
    </div>
  );
}
