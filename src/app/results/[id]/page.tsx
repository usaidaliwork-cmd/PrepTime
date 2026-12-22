import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { GraphPaper } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/features/auth/session";
import {
  REAL_TEST_SECONDS_PER_QUESTION,
  accuracyOf,
  averageSeconds,
  formatSeconds,
  strengthsAndWeaknesses,
  type Verdict,
} from "@/features/results/analysis";
import { AccuracyBar } from "@/features/results/components/bits";
import { PracticeTopicButton } from "@/features/results/components/PracticeTopicButton";
import { formatDateTime } from "@/features/results/format";
import { getPercentile, getReview, type Percentile } from "@/features/results/queries";
import type { ResultSummary, Review, TopicResult } from "@/features/results/types";
import { getOwnAttempt } from "@/features/tests/queries";

export const metadata: Metadata = { title: "Result" };

export default function ResultPage({ params }: PageProps<"/results/[id]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-line" />}>
        <Result params={params} />
      </Suspense>
    </div>
  );
}

async function Result({ params }: { params: PageProps<"/results/[id]">["params"] }) {
  const { id } = await params;
  await requireUser(`/results/${id}`);
  const attempt = await getOwnAttempt(id);
  if (!attempt) notFound();
  if (attempt.status === "in_progress") redirect(`/tests/attempt/${id}`);
  const r = attempt.result_summary;
  if (!r) notFound();
  const [review, percentile] = await Promise.all([getReview(id), attempt.template_id ? getPercentile(id) : null]);
  if (review.kind !== "ok") notFound();

  const { weakest, strongest, judged } = strengthsAndWeaknesses(r);
  const label = questionLabeller(review.review);

  return (
    <>
      <p className="text-sm text-muted">
        {attempt.code} · {formatDateTime(attempt.started_at)} ·{" "}
        {attempt.status === "expired" ? "finished when time ran out" : "submitted"}
      </p>
      <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{attempt.name}</h1>

      {/* Score */}
      <section aria-label="Score" className="relative isolate mt-5 overflow-hidden rounded-card bg-brand-950 p-5 text-white shadow-lg sm:p-8">
        <GraphPaper />
        <div className="flex flex-wrap items-center gap-6 sm:gap-10">
          <ScoreRing value={r.percentage} size={148} stroke={13} track="rgb(255 255 255 / 0.14)" color="var(--color-accent-400)">
            <p className="text-4xl font-bold tracking-tight">{r.percentage}%</p>
          </ScoreRing>
          <div className="min-w-60 flex-1">
            <p className="text-brand-100">Your score</p>
            <p className="text-4xl font-bold tracking-tight" data-testid="score">
              {r.score} <span className="text-2xl font-semibold text-brand-200">/ {r.max_score}</span>
            </p>
            <div aria-hidden className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-white/15">
              <span className="bg-brand-400" style={{ width: `${(r.correct / r.total) * 100}%` }} />
              <span className="bg-red-400" style={{ width: `${(r.wrong / r.total) * 100}%` }} />
            </div>
            <dl className="mt-3 flex flex-wrap gap-x-7 gap-y-2">
              <Count value={r.correct} label="Correct" dot="bg-brand-400" />
              <Count value={r.wrong} label="Wrong" dot="bg-red-400" />
              <Count value={r.unanswered} label="Unanswered" dot="bg-white/40" />
            </dl>
            <PercentileLine percentile={percentile} />
          </div>
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href={`/results/${id}/review`} size="lg" variant="accent">
            Review answers and solutions
          </ButtonLink>
          <ButtonLink href="/tests" size="lg" variant="outlineInverse">
            Take another test
          </ButtonLink>
        </div>
      </section>

      {/* Sections */}
      {r.sections.length > 1 && (
        <Card className="mt-6 overflow-x-auto">
          <h2 className="text-lg font-semibold">By section</h2>
          <table className="mt-3 w-full min-w-[32rem] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="py-2 font-medium">Section</th>
                <th className="py-2 text-right font-medium">Score</th>
                <th className="w-40 py-2 pl-4 font-medium">Accuracy</th>
                <th className="py-2 text-right font-medium">Avg time</th>
              </tr>
            </thead>
            <tbody>
              {r.sections.map((s) => (
                <tr key={s.index} className="border-b border-line last:border-0">
                  <td className="py-2">{s.name}</td>
                  <td className="py-2 text-right font-semibold tabular-nums">
                    {s.score} / {s.max_score}
                  </td>
                  <td className="py-2 pl-4">
                    <AccuracyBar value={accuracyOf(s)} />
                  </td>
                  <td className="py-2 text-right tabular-nums">{formatSeconds(averageSeconds(s.time_spent_seconds, s.total))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Strengths and weaknesses */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="text-lg font-semibold">Work on these</h2>
          {judged === 0 ? (
            <p className="mt-2 text-sm text-muted">
              Each topic had fewer than 3 questions in this test, which is too few to judge. Your{" "}
              <Link href="/progress" className="font-semibold text-brand-700 hover:underline">
                topic progress
              </Link>{" "}
              combines all your tests.
            </p>
          ) : weakest.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No weak areas with 3 or more questions in this test. Well done!</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {weakest.map((v) => (
                <VerdictRow key={`${v.kind}:${v.topic}:${v.name}`} v={v} practice />
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">Your strengths</h2>
          {strongest.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Strengths show up here once you score 60% or more in a topic with 3+ questions.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {strongest.map((v) => (
                <VerdictRow key={`${v.kind}:${v.topic}:${v.name}`} v={v} />
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Topics and subtopics */}
      <Card className="mt-6">
        <h2 className="text-lg font-semibold">By topic</h2>
        <p className="text-sm text-muted">Tap a topic to see its subtopics.</p>
        {r.sections.map((s) => {
          const topics = r.topics.filter((t) => t.section_index === s.index);
          if (topics.length === 0) return null;
          return (
            <div key={s.index} className="mt-4">
              {r.sections.length > 1 && <h3 className="text-sm font-semibold text-muted">{s.name}</h3>}
              <div className="mt-1 divide-y divide-line">
                {topics.map((t) => (
                  <TopicRow key={t.topic_id} t={t} />
                ))}
              </div>
            </div>
          );
        })}
      </Card>

      {/* Time */}
      <TimeAnalysis r={r} id={id} label={label} />

      <p className="mt-6 text-sm">
        <Link href="/history" className="font-semibold text-brand-700 hover:underline">
          See all your past tests
        </Link>
      </p>
    </>
  );
}

function Count({ value, label, dot }: { value: number; label: string; dot: string }) {
  return (
    <div className="flex items-center gap-2">
      <span aria-hidden className={`size-2.5 rounded-full ${dot}`} />
      <dt className="order-last text-brand-100">{label}</dt>
      <dd className="font-bold tabular-nums">{value}</dd>
    </div>
  );
}

function PercentileLine({ percentile }: { percentile: Percentile | null }) {
  if (!percentile) return null;
  if (percentile.percentile === null) {
    return (
      <p className="mt-3 text-sm opacity-90">
        Your ranking appears once {percentile.needed} students have taken this test ({percentile.compared} so far).
      </p>
    );
  }
  return (
    <p className="mt-3 text-sm opacity-95">
      You scored higher than <strong>{percentile.percentile}%</strong> of the {percentile.compared} students who took this test.
    </p>
  );
}

function VerdictRow({ v, practice = false }: { v: Verdict; practice?: boolean }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="font-medium">{v.name}</p>
        <p className="text-xs text-muted">
          {v.kind === "subtopic" ? `${v.topic} · ` : ""}
          {v.correct} of {v.total} correct ({v.accuracy}%)
        </p>
      </div>
      {practice && <PracticeTopicButton topicId={v.topicId} subtopic={v.kind === "subtopic" ? v.name : ""} label="Practice" />}
    </li>
  );
}

function TopicRow({ t }: { t: TopicResult }) {
  const hasSubtopics = t.subtopics.length > 1 || (t.subtopics.length === 1 && t.subtopics[0].name !== "");
  const row = (
    <span className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[1fr_9rem_7rem_5rem]">
      <span className="font-medium">{t.name}</span>
      <span className="text-right text-xs text-muted sm:order-last">avg {formatSeconds(averageSeconds(t.time_spent_seconds, t.total))}</span>
      <span className="text-xs text-muted">
        <span className="text-success">{t.correct} ✓</span> · <span className="text-danger">{t.wrong} ✗</span> · {t.unanswered} skipped
      </span>
      <AccuracyBar value={accuracyOf(t)} className="text-sm" />
    </span>
  );
  if (!hasSubtopics) return <div className="py-2.5 pl-5">{row}</div>;
  return (
    <details className="group py-2.5">
      <summary className="flex cursor-pointer list-none gap-2">
        <span aria-hidden className="mt-0.5 text-subtle transition group-open:rotate-90">▸</span>
        {row}
      </summary>
      <div className="mt-2 ml-5 space-y-1.5 border-l-2 border-line pl-3">
        {t.subtopics.map((s) => (
          <div key={s.name} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm sm:grid-cols-[1fr_9rem_7rem_5rem]">
            <span>{s.name || "Other"}</span>
            <span className="text-right text-xs text-muted sm:order-last">avg {formatSeconds(averageSeconds(s.time_spent_seconds, s.total))}</span>
            <span className="text-xs text-muted">
              {s.correct}/{s.total} correct{s.unanswered ? ` · ${s.unanswered} skipped` : ""}
            </span>
            <AccuracyBar value={accuracyOf(s)} className="text-xs" />
          </div>
        ))}
      </div>
    </details>
  );
}

type Labeller = (position: number) => { text: string; topic: string; section: number };

/** "Physics Q12", numbered inside each section like on the exam screen. */
function questionLabeller(review: Review): Labeller {
  const numbers = new Map<number, number>();
  const counters = new Map<number, number>();
  for (const q of review.questions) {
    const n = (counters.get(q.section_index) ?? 0) + 1;
    counters.set(q.section_index, n);
    numbers.set(q.position, n);
  }
  const byPosition = new Map(review.questions.map((q) => [q.position, q]));
  const multi = review.sections.length > 1;
  return (position) => {
    const q = byPosition.get(position);
    const section = review.sections[q?.section_index ?? 0];
    return {
      text: `${multi && section ? `${section.name} ` : ""}Q${numbers.get(position) ?? position + 1}`,
      topic: q?.topic ?? "",
      section: q?.section_index ?? 0,
    };
  };
}

function TimeAnalysis({ r, id, label }: { r: ResultSummary; id: string; label: Labeller }) {
  const avg = averageSeconds(r.time_spent_seconds, r.total);
  const pace = avg <= REAL_TEST_SECONDS_PER_QUESTION ? "within" : "slower than";
  const link = (position: number) => `/results/${id}/review?section=${label(position).section}#q-${position}`;
  return (
    <Card className="mt-6">
      <h2 className="text-lg font-semibold">Time</h2>
      <p className="mt-2 text-sm">
        You spent <strong>{formatSeconds(r.time_spent_seconds)}</strong>, an average of{" "}
        <strong>{formatSeconds(avg)}</strong> per question. That is {pace} the real test&apos;s pace of{" "}
        {REAL_TEST_SECONDS_PER_QUESTION} seconds per question.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold">Slowest questions</h3>
          {r.slowest.length === 0 ? (
            <p className="mt-1 text-sm text-muted">No time recorded.</p>
          ) : (
            <ul className="mt-1 space-y-1 text-sm">
              {r.slowest.map((s) => (
                <li key={s.position} className="flex justify-between gap-2">
                  <Link href={link(s.position)} className="text-brand-700 hover:underline">
                    {label(s.position).text} <span className="text-muted">· {label(s.position).topic}</span>
                  </Link>
                  <span className="whitespace-nowrap tabular-nums">{formatSeconds(s.seconds)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="text-sm font-semibold">Answered too fast and wrong</h3>
          <p className="text-xs text-muted">Under 15 seconds: read these again carefully.</p>
          {r.too_fast_wrong.length === 0 ? (
            <p className="mt-1 text-sm text-muted">None. Good, careful work.</p>
          ) : (
            <ul className="mt-1 flex flex-wrap gap-1.5 text-sm">
              {r.too_fast_wrong.map((p) => (
                <li key={p}>
                  <Link href={link(p)} className="inline-block rounded bg-red-50 px-2 py-0.5 text-red-800 hover:underline">
                    {label(p).text}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
