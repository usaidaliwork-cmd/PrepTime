import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { MathText } from "@/components/math/MathText";
import { requireUser } from "@/features/auth/session";
import { formatSeconds } from "@/features/results/analysis";
import { getReview } from "@/features/results/queries";
import type { ReviewQuestion } from "@/features/results/types";

export const metadata: Metadata = { title: "Review answers" };

const FILTERS = [
  ["all", "All"],
  ["wrong", "Wrong"],
  ["unanswered", "Unanswered"],
  ["marked", "Marked"],
  ["correct", "Correct"],
] as const;
type Filter = (typeof FILTERS)[number][0];

export default function ReviewPage({ params, searchParams }: PageProps<"/results/[id]/review">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-line" />}>
        <ReviewContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

async function ReviewContent({
  params,
  searchParams,
}: {
  params: PageProps<"/results/[id]/review">["params"];
  searchParams: PageProps<"/results/[id]/review">["searchParams"];
}) {
  const { id } = await params;
  const sp = await searchParams;
  await requireUser(`/results/${id}/review`);
  const result = await getReview(id);
  if (result.kind === "in-progress") redirect(`/tests/attempt/${id}`);
  if (result.kind === "not-found") notFound();
  const review = result.review;

  // Filters come from the address bar; anything unexpected falls back to a default.
  const multi = review.sections.length > 1;
  const sectionParam = one(sp.section);
  const section =
    sectionParam === "all" ? "all" : Number.isInteger(Number(sectionParam)) && review.sections[Number(sectionParam)] ? Number(sectionParam) : multi ? 0 : "all";
  const filterParam = one(sp.filter) as Filter | undefined;
  const filter: Filter = FILTERS.some(([f]) => f === filterParam) ? filterParam! : "all";
  const topicParam = one(sp.topic) ?? "";

  const inSection = review.questions.filter((q) => section === "all" || q.section_index === section);
  const topics = [...new Map(inSection.map((q) => [q.topic_id, q.topic])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const topic = topics.some(([t]) => t === topicParam) ? topicParam : "";

  const numbers = new Map<number, number>();
  const counters = new Map<number, number>();
  for (const q of review.questions) {
    const n = (counters.get(q.section_index) ?? 0) + 1;
    counters.set(q.section_index, n);
    numbers.set(q.position, n);
  }

  const shown = inSection.filter(
    (q) =>
      (!topic || q.topic_id === topic) &&
      (filter === "all" ||
        (filter === "wrong" && q.selected !== null && q.selected !== q.correct) ||
        (filter === "unanswered" && q.selected === null) ||
        (filter === "marked" && q.marked) ||
        (filter === "correct" && q.selected === q.correct)),
  );

  const href = (change: Record<string, string>) => {
    const next = new URLSearchParams({ section: String(section), filter, ...(topic ? { topic } : {}), ...change });
    if (change.section !== undefined) next.delete("topic");
    return `/results/${id}/review?${next.toString()}`;
  };

  return (
    <>
      <Link href={`/results/${id}`} className="text-sm font-medium text-brand-700 hover:underline">
        ← Back to result
      </Link>
      <h1 className="mt-2 text-3xl font-bold">Review: {review.name}</h1>

      {multi && (
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Sections">
          {[...review.sections.map((s) => [String(s.index), s.name] as const), ["all", "All sections"] as const].map(([value, name]) => (
            <Link
              key={value}
              href={href({ section: value })}
              aria-current={String(section) === value ? "page" : undefined}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${String(section) === value ? "bg-brand-700 text-white" : "bg-surface text-ink ring-1 ring-line hover:ring-brand-500"}`}
            >
              {name}
            </Link>
          ))}
        </nav>
      )}

      <nav className="mt-3 flex flex-wrap gap-2" aria-label="Show">
        {FILTERS.map(([value, name]) => (
          <Link
            key={value}
            href={href({ filter: value })}
            aria-current={filter === value ? "page" : undefined}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${filter === value ? "bg-brand-950 text-white" : "bg-surface ring-1 ring-line hover:ring-brand-500"}`}
          >
            {name}
          </Link>
        ))}
      </nav>

      {topics.length > 1 && (
        <form method="get" className="mt-3 flex flex-wrap items-center gap-2">
          <input type="hidden" name="section" value={String(section)} />
          <input type="hidden" name="filter" value={filter} />
          <label htmlFor="topic" className="text-sm text-muted">
            Topic
          </label>
          <select id="topic" name="topic" defaultValue={topic} className="rounded-control border border-field bg-surface px-2 py-1.5 text-sm">
            <option value="">All topics</option>
            {topics.map(([tid, name]) => (
              <option key={tid} value={tid}>
                {name}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-control border border-field bg-surface px-3 py-1.5 text-sm font-medium hover:border-brand-500">
            Apply
          </button>
        </form>
      )}

      <p className="mt-4 text-sm text-muted" role="status">
        Showing {shown.length} of {inSection.length} questions
      </p>

      <ol className="mt-3 space-y-4">
        {shown.map((q) => (
          <QuestionCard
            key={q.position}
            q={q}
            label={`${multi ? `${review.sections[q.section_index]?.name ?? ""} ` : ""}Q${numbers.get(q.position)}`}
          />
        ))}
      </ol>
      {shown.length === 0 && <p className="mt-6 text-center text-muted">No questions match these filters.</p>}
    </>
  );
}

function QuestionCard({ q, label }: { q: ReviewQuestion; label: string }) {
  const outcome = q.selected === null ? "unanswered" : q.selected === q.correct ? "correct" : "wrong";
  const badge = {
    correct: ["bg-green-50 text-green-800 ring-green-600/30", "✓ Correct"],
    wrong: ["bg-red-50 text-red-800 ring-red-600/30", "✗ Wrong"],
    unanswered: ["bg-slate-50 text-slate-700 ring-slate-400/30", "○ Not answered"],
  }[outcome];
  return (
    <li id={`q-${q.position}`} className="scroll-mt-20 rounded-card border border-line bg-surface p-4 shadow-card sm:p-6" data-testid="review-question">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        <span className="font-semibold text-ink">{label}</span>
        <span>·</span>
        <span>
          {q.topic}
          {q.subtopic ? ` › ${q.subtopic}` : ""}
        </span>
        <span>·</span>
        <span className="capitalize">{q.difficulty}</span>
        <span>·</span>
        <span>{formatSeconds(q.time_spent)}</span>
        <span className="ml-auto flex gap-1.5">
          {q.marked && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-violet-800 ring-1 ring-violet-600/30">Marked</span>}
          <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ${badge[0]}`}>{badge[1]}</span>
        </span>
      </div>

      <div className="mt-3 text-lg leading-relaxed whitespace-pre-wrap break-words">
        <MathText text={q.text} latex={q.has_latex} />
      </div>

      <ul className="mt-3 space-y-2">
        {q.options.map((option, i) => {
          const isCorrect = i === q.correct;
          const isMine = i === q.selected;
          const style = isCorrect
            ? "border-green-600 bg-green-50"
            : isMine
              ? "border-red-500 bg-red-50"
              : "border-line";
          return (
            <li key={i} className={`flex items-start gap-2 rounded-control border px-3 py-2 ${style}`}>
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${isCorrect ? "bg-green-700 text-white" : isMine ? "bg-red-600 text-white" : "bg-canvas text-muted ring-1 ring-line"}`}
                aria-hidden
              >
                {isCorrect ? "✓" : isMine ? "✗" : "ABCD"[i]}
              </span>
              <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">
                <MathText text={option} latex={q.has_latex} />
              </span>
              {(isCorrect || isMine) && (
                <span className="shrink-0 text-xs font-medium text-muted">
                  {isCorrect && isMine ? "Your answer · correct" : isCorrect ? "Correct answer" : "Your answer"}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {q.solution && (
        <div className="mt-4 rounded-control bg-brand-50 p-4">
          <p className="font-semibold">Solution</p>
          <div className="mt-1 whitespace-pre-wrap break-words text-ink/85">
            <MathText text={q.solution} latex={q.has_latex} />
          </div>
        </div>
      )}
    </li>
  );
}
