"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MathText } from "@/components/math/MathText";
import { Button, ButtonLink, buttonClasses } from "@/components/ui/Button";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { SITE_URL } from "@/lib/seo";
import { ExamScreen } from "@/features/tests/components/ExamScreen";
import { finishSampleAction } from "./actions";
import { buildSampleAttempt } from "./attempt";
import { scoreSample } from "./score";
import type { SampleAnswers, SampleKey, SampleQuestion } from "./types";

/** The ten questions on the same exam screen as the real mocks, then the score and solutions. Nothing is saved. */
export function SampleTest({ questions }: { questions: SampleQuestion[] }) {
  // Set in the browser: the page itself is built in advance and cannot know the time.
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [result, setResult] = useState<{ answers: SampleAnswers; keys: SampleKey[] } | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (startedAt !== null) return;
    const t = setTimeout(() => setStartedAt(Date.now()), 0);
    return () => clearTimeout(t);
  }, [startedAt]);

  // Show the result from its top and move screen readers to it.
  useEffect(() => {
    if (!result) return;
    window.scrollTo(0, 0);
    top.current?.focus({ preventScroll: true });
  }, [result]);

  const attempt = useMemo(() => buildSampleAttempt(questions, startedAt), [questions, startedAt]);

  const finish = useCallback(async (answers: SampleAnswers) => {
    const keys = await finishSampleAction(answers);
    if (!keys) throw new Error("The answers were not accepted");
    setResult({ answers, keys });
  }, []);

  if (!result) return <ExamScreen attempt={attempt} onGuestFinish={finish} />;

  return (
    <div ref={top} tabIndex={-1} className="outline-none!">
      <SampleResult
        questions={questions}
        keys={result.keys}
        answers={result.answers}
        onRestart={() => {
          setStartedAt(null);
          setResult(null);
        }}
      />
    </div>
  );
}

function SampleResult({
  questions,
  keys,
  answers,
  onRestart,
}: {
  questions: SampleQuestion[];
  keys: SampleKey[];
  answers: SampleAnswers;
  onRestart: () => void;
}) {
  const score = scoreSample(questions, keys, answers);
  return (
    <>
      <section className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center gap-6">
          <ScoreRing value={(score.correct / score.total) * 100} size={128} stroke={12}>
            <p className="text-3xl font-bold tracking-tight" data-testid="sample-score">
              {score.correct}/{score.total}
            </p>
          </ScoreRing>
          <div className="min-w-48 flex-1">
            <h2 className="text-xl font-bold">Your score</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {score.subjects.map((s) => (
                <li key={s.subject} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-2">
                  {s.subject}
                  <span aria-hidden className="h-2 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full bg-brand-600" style={{ width: `${(s.correct / s.total) * 100}%` }} />
                  </span>
                  <span className="text-right font-semibold tabular-nums">
                    {s.correct}/{s.total}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`I got ${score.correct}/${score.total} on these NET practice questions. Can you beat me? ${SITE_URL}/try`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses("secondary", "md", "border-green-600 text-green-800 hover:bg-green-50")}
          >
            <WhatsAppIcon />
            Challenge a friend
          </a>
          <ButtonLink href="/books" variant="secondary">
            Get 7,000+ more MCQs (free PDF)
          </ButtonLink>
        </div>
        <div className="mt-5 rounded-control bg-brand-50 p-4">
          <p className="font-semibold">The real NET has 200 of these in 180 minutes.</p>
          <p className="mt-1 text-sm text-muted">
            Make a free account to take full timed mocks, save every score and see your weak topics. This score is not saved.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/signup" size="lg">
              Create a free account
            </ButtonLink>
            <Button variant="secondary" size="lg" onClick={onRestart}>
              Try these again
            </Button>
          </div>
        </div>
      </section>

      <h2 className="mt-8 text-xl font-bold">Answers and solutions</h2>
      <ol className="mt-3 space-y-4">
        {questions.map((q, i) => {
          const mine = answers[i];
          const { correct, solution } = keys[i];
          const badge =
            mine === null
              ? ["bg-slate-50 text-slate-700 ring-slate-400/30", "○ Not answered"]
              : mine === correct
                ? ["bg-green-50 text-green-800 ring-green-600/30", "✓ Correct"]
                : ["bg-red-50 text-red-800 ring-red-600/30", "✗ Wrong"];
          return (
            <li key={q.id} className="rounded-card border border-line bg-surface p-4 shadow-card" data-testid="sample-review">
              <div className="flex items-start justify-between gap-3 text-xs text-muted">
                <span>
                  <span className="font-semibold text-ink">Q{i + 1}</span> · {q.subject} › {q.topic}
                </span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 font-medium ring-1 ${badge[0]}`}>{badge[1]}</span>
              </div>
              <div className="mt-3 break-words whitespace-pre-wrap">
                <MathText text={q.text} latex={q.latex} />
              </div>
              <dl className="mt-3 space-y-1 text-sm">
                {mine !== null && mine !== correct && (
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-muted">Your answer:</dt>
                    <dd className="text-red-800">
                      <MathText text={q.options[mine]} latex={q.latex} />
                    </dd>
                  </div>
                )}
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted">Correct answer:</dt>
                  <dd className="font-semibold text-green-800">
                    <MathText text={q.options[correct]} latex={q.latex} />
                  </dd>
                </div>
              </dl>
              <div className="mt-3 rounded-control bg-canvas p-3 text-sm">
                <p className="font-semibold">Solution</p>
                <div className="mt-1 break-words whitespace-pre-wrap text-muted">
                  <MathText text={solution} latex={q.latex} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 text-center">
        <ButtonLink href="/signup" size="lg">
          Create a free account
        </ButtonLink>
      </div>
    </>
  );
}

function WhatsAppIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5 text-green-600" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}
