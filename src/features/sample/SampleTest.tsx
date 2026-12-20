"use client";

import { useEffect, useRef, useState } from "react";
import { MathText } from "@/components/math/MathText";
import { Button, ButtonLink } from "@/components/ui/Button";
import { finishSampleAction } from "./actions";
import { scoreSample } from "./score";
import type { SampleAnswers, SampleKey, SampleQuestion } from "./types";

const LETTERS = ["A", "B", "C", "D"];

/** Ten questions, one at a time, then the score and solutions. Nothing is saved. */
export function SampleTest({ questions }: { questions: SampleQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<SampleAnswers>(() => questions.map(() => null));
  const [keys, setKeys] = useState<SampleKey[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // After Next, Back or Finish: bring the new content to the top and tell screen readers.
  useEffect(() => {
    if (!moved.current) return;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }, [index, keys]);

  const go = (to: number) => {
    moved.current = true;
    setIndex(to);
  };

  async function finish() {
    setBusy(true);
    setFailed(false);
    const result = await finishSampleAction(answers).catch(() => null);
    setBusy(false);
    if (!result) return setFailed(true);
    moved.current = true;
    setKeys(result);
  }

  if (keys) {
    return (
      <div ref={top} tabIndex={-1} className="scroll-mt-20 outline-none!">
        <SampleResult
          questions={questions}
          keys={keys}
          answers={answers}
          onRestart={() => {
            setAnswers(questions.map(() => null));
            setKeys(null);
            go(0);
          }}
        />
      </div>
    );
  }

  const q = questions[index];
  const last = index === questions.length - 1;
  const skipped = answers.filter((a) => a === null).length;

  return (
    <div ref={top} tabIndex={-1} className="scroll-mt-20 rounded-card border border-line bg-surface p-4 shadow-card outline-none! sm:p-6">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold">
          Question {index + 1} of {questions.length}
        </span>
        <span className="text-muted">{q.subject}</span>
      </div>
      <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full bg-brand-600 transition-[width] motion-reduce:transition-none"
          style={{ width: `${((index + 1) / questions.length) * 100}%` }}
        />
      </div>

      <fieldset key={q.id} className="mt-5 min-w-0">
        <legend className="text-lg break-words whitespace-pre-wrap">
          <MathText text={q.text} latex={q.latex} />
        </legend>
        <div className="mt-4 space-y-2">
          {q.options.map((option, i) => (
            <label
              key={i}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-line px-3 py-2 hover:border-brand-500 has-checked:border-brand-600 has-checked:bg-brand-50 has-focus-visible:ring-2 has-focus-visible:ring-brand-500"
            >
              <input
                type="radio"
                name={q.id}
                checked={answers[index] === i}
                onChange={() => setAnswers((a) => a.map((v, n) => (n === index ? i : v)))}
                className="size-4 shrink-0 accent-brand-700"
              />
              <span aria-hidden className="font-semibold text-muted">
                {LETTERS[i]}
              </span>
              <span className="min-w-0 flex-1 break-words">
                <MathText text={option} latex={q.latex} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {failed && (
        <p role="alert" className="mt-4 text-sm text-danger">
          We could not check your answers. Check your connection and try again.
        </p>
      )}
      <div className="mt-6 flex items-center justify-between gap-3">
        <Button variant="secondary" size="lg" disabled={index === 0 || busy} onClick={() => go(index - 1)}>
          Back
        </Button>
        {last ? (
          <Button size="lg" disabled={busy} onClick={finish}>
            {busy ? "Checking…" : "See my score"}
          </Button>
        ) : (
          <Button size="lg" onClick={() => go(index + 1)}>
            {answers[index] === null ? "Skip" : "Next"}
          </Button>
        )}
      </div>
      {last && skipped > 0 && (
        <p className="mt-3 text-right text-sm text-muted">
          {skipped} not answered. Wrong answers cost nothing, so guess.
        </p>
      )}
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
        <h2 className="text-sm font-semibold text-muted">Your score</h2>
        <p className="mt-1 text-4xl font-bold text-brand-700" data-testid="sample-score">
          {score.correct}/{score.total}
        </p>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {score.subjects.map((s) => (
            <li key={s.subject}>
              {s.subject}{" "}
              <span className="font-semibold">
                {s.correct}/{s.total}
              </span>
            </li>
          ))}
        </ul>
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
