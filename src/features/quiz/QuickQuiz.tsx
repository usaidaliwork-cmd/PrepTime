"use client";

import { useState, useTransition } from "react";
import { MathText } from "@/components/math/MathText";
import { ButtonLink } from "@/components/ui/Button";
import { checkQuizAnswerAction } from "./actions";
import type { QuizKey, QuizQuestion } from "./types";

const SUBJECT_TINT: Record<string, string> = {
  Mathematics: "bg-brand-100 text-brand-800",
  Physics: "bg-sky-100 text-sky-800",
  English: "bg-amber-100 text-amber-800",
};

/** Five questions, one at a time: pick an option and see straight away whether it is right and how to solve it. */
export function QuickQuiz({ questions }: { questions: QuizQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [key, setKey] = useState<QuizKey | null>(null);
  const [score, setScore] = useState(0);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const done = index >= questions.length;
  const q = questions[Math.min(index, questions.length - 1)];

  const choose = (choice: number) => {
    if (picked !== null) return;
    setPicked(choice);
    setFailed(false);
    start(async () => {
      const k = await checkQuizAnswerAction(index, choice).catch(() => null);
      if (!k) {
        setPicked(null);
        setFailed(true);
        return;
      }
      setKey(k);
      if (k.correct === choice) setScore((s) => s + 1);
    });
  };
  const next = () => {
    setIndex((i) => i + 1);
    setPicked(null);
    setKey(null);
  };

  return (
    <section aria-label="Quick quiz" className="relative rounded-card border border-line bg-surface/95 p-5 shadow-xl shadow-brand-900/10 backdrop-blur sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-ink">
          Quick quiz: try one now <span className="hidden font-normal text-muted sm:inline">· no sign-up</span>
        </p>
        <ol className="flex gap-1.5" aria-label={`Question ${Math.min(index + 1, questions.length)} of ${questions.length}`}>
          {questions.map((x, i) => (
            <li key={x.id} className={`h-1.5 w-4 rounded-full sm:w-6 ${i < index || (i === index && key) ? "bg-brand-600" : i === index ? "bg-brand-200" : "bg-line"}`} />
          ))}
        </ol>
      </div>

      {done ? (
        <div className="py-2 text-center" aria-live="polite">
          <p className="mt-4 text-sm font-semibold text-muted">Your score</p>
          <p className="text-5xl font-bold text-brand-700" data-testid="quiz-score">
            {score}/{questions.length}
          </p>
          <p className="mx-auto mt-2 max-w-xs text-sm text-muted">
            {score === questions.length ? "Perfect! Now try it against the clock." : score >= 3 ? "Good start. The real test gives you 54 seconds a question." : "Every mistake now is one you won't make in the real test."}
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <ButtonLink href="/try" size="lg">
              Try 10 timed questions
            </ButtonLink>
            <ButtonLink href="/books" size="lg" variant="secondary">
              Get 7,000+ free MCQs (PDF)
            </ButtonLink>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${SUBJECT_TINT[q.subject] ?? "bg-canvas text-ink"}`}>{q.subject}</span>
            {q.topic}
          </p>
          <div className="mt-3 min-h-12 font-medium break-words text-ink">
            <MathText text={q.text} latex={q.latex} />
          </div>
          <div className="mt-4 grid gap-2">
            {q.options.map((o, i) => {
              const state = key === null ? (picked === i ? "picked" : "idle") : i === key.correct ? "right" : picked === i ? "wrong" : "idle";
              const look = {
                idle: "border-line bg-surface hover:border-brand-500 hover:bg-brand-50",
                picked: "border-brand-500 bg-brand-50",
                right: "border-green-600 bg-green-50 text-green-900",
                wrong: "border-red-500 bg-red-50 text-red-900",
              }[state];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => choose(i)}
                  disabled={picked !== null}
                  className={`flex min-h-11 items-center gap-3 rounded-control border-2 px-3 py-2 text-left transition-colors disabled:cursor-default ${look}`}
                >
                  <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-canvas text-xs font-bold text-muted">
                    {state === "right" ? "✓" : state === "wrong" ? "✗" : "ABCD"[i]}
                  </span>
                  <span className="min-w-0 break-words">
                    <MathText text={o} latex={q.latex} />
                  </span>
                  {state === "right" || state === "wrong" ? <span className="sr-only">{state === "right" ? "(correct answer)" : "(your answer, wrong)"}</span> : null}
                </button>
              );
            })}
          </div>
          <div aria-live="polite">
            {pending && <p className="mt-3 text-sm text-muted">Checking…</p>}
            {failed && <p className="mt-3 text-sm text-danger">Could not check that answer. Please try again.</p>}
            {key && (
              <div className="mt-4">
                <p className={`font-bold ${key.correct === picked ? "text-green-700" : "text-red-700"}`}>{key.correct === picked ? "Correct! 🎉" : "Not quite."}</p>
                <div className="mt-2 rounded-control bg-canvas p-3 text-sm break-words whitespace-pre-wrap text-muted">
                  <MathText text={key.solution} latex={q.latex} />
                </div>
                <button type="button" onClick={next} className="mt-4 h-11 w-full rounded-control bg-brand-700 font-semibold text-white transition-colors hover:bg-brand-800">
                  {index + 1 < questions.length ? "Next question →" : "See my score →"}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
