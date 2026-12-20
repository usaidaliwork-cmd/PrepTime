"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MathText } from "@/components/math/MathText";
import { afterSave, numberInSection, sectionSummary, statusOf, target, type Move, type Status } from "../engine/navigation";
import { SaveQueue, type SaveStatus, type SendResult } from "../engine/saveQueue";
import { clockOffset, displayMinutes, formatClockTime, formatMinutesSeconds, isLowTime, remainingMs } from "../engine/timer";
import type { ExamAttempt, SaveItem } from "../types";
import {
  ClockIcon,
  CollapseIcon,
  FirstIcon,
  HelpIcon,
  LastIcon,
  MoreIcon,
  NextIcon,
  NextSectionIcon,
  PrevIcon,
  PrevSectionIcon,
  ReviewIcon,
  SaveIcon,
} from "./ExamIcons";

/**
 * The test-taking screen, laid out like the computer-based NUST test (CBNET)
 * so students practise on a familiar interface (see docs/cbnet-reference.png).
 *
 * Answers change on screen instantly and are saved in the background by a
 * SaveQueue (works offline, retries). The countdown comes from the server's
 * end time. Correct answers are never on this page: grading happens on the
 * server after "Finish".
 *
 * The public sample (/try) passes `onGuestFinish`: then nothing is saved or
 * sent while answering, and the chosen options are handed to it at the end.
 */

type Answer = { selected: number | null; marked: boolean; visited: boolean };
type Overlay = null | "review" | "help" | "finish" | "more";
type Phase = "running" | "submitting" | "submit-failed";

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "All answers saved",
  saving: "Saving…",
  offline: "Offline: answers kept on this device, retrying",
  closed: "Time is up",
};

export function ExamScreen({
  attempt,
  onGuestFinish,
}: {
  attempt: ExamAttempt;
  /** Guest mode: receives the chosen options; throw if they could not be handed in. */
  onGuestFinish?: (selected: (number | null)[]) => Promise<void>;
}) {
  const guest = onGuestFinish !== undefined;
  const questions = attempt.questions;
  const sections = attempt.sections;

  const [answers, setAnswers] = useState<Answer[]>(() =>
    questions.map((q) => ({ selected: q.selected, marked: q.marked, visited: q.visited })),
  );
  const [current, setCurrent] = useState(() => {
    const firstUnvisited = questions.find((q) => !q.visited);
    return firstUnvisited?.position ?? 0;
  });
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [phase, setPhase] = useState<Phase>("running");
  const [collapsed, setCollapsed] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  // Device time and its difference from the server clock. Null until the page
  // is running in the browser (the server cannot know the device clock).
  const [clock, setClock] = useState<{ now: number; offset: number } | null>(null);

  // The latest answers and position, for event handlers and timers. Every
  // change goes through setAnswersNow / setCurrentNow so these never lag behind.
  const answersRef = useRef(answers);
  const currentRef = useRef(current);
  const timeRef = useRef<number[]>(questions.map((q) => q.time_spent));
  const enteredAtRef = useRef<number>(0);
  const queueRef = useRef<SaveQueue | null>(null);
  const finishingRef = useRef(false);
  const finishRef = useRef<() => void>(() => {});

  const setAnswersNow = useCallback((next: Answer[]) => {
    answersRef.current = next;
    setAnswers(next);
  }, []);
  const setCurrentNow = useCallback((pos: number) => {
    currentRef.current = pos;
    setCurrent(pos);
  }, []);

  const q = questions[current];
  const a = answers[current];
  const section = sections[q.section_index];
  const { n, of } = numberInSection(questions, current);

  // ---------- time spent per question ----------
  /** Add the time since the question was opened to its total. */
  const commitTime = useCallback(() => {
    const started = enteredAtRef.current;
    if (started > 0 && document.visibilityState === "visible") {
      const pos = currentRef.current;
      timeRef.current[pos] += (performance.now() - started) / 1000;
    }
    enteredAtRef.current = performance.now();
  }, []);

  const itemFor = useCallback((pos: number, answer: Answer): SaveItem => {
    return { position: pos, selected: answer.selected, marked: answer.marked, time: Math.round(timeRef.current[pos]) };
  }, []);

  // ---------- set-up: clock, save queue, restore unsent answers ----------
  useEffect(() => {
    const offset = clockOffset(attempt.server_now, Date.now());
    enteredAtRef.current = performance.now();

    const queue = guest ? null : new SaveQueue({
      send: async (items, { keepalive }): Promise<SendResult> => {
        const res = await fetch(`/api/attempts/${attempt.id}/responses`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
          keepalive,
          credentials: "same-origin",
        });
        if (res.ok) return { ok: true };
        if (res.status === 409 || res.status === 404) return { ok: false, closed: true };
        if (res.status === 400) return { ok: true }; // malformed: retrying cannot help
        return { ok: false };
      },
      onStatus: (status) => {
        setSaveStatus(status);
        // the server says time is up (or the test was finished elsewhere)
        if (status === "closed") finishRef.current();
      },
      storage: window.localStorage,
      storageKey: `exam-answers:${attempt.id}`,
    });
    queueRef.current = queue;

    // Answers saved on this device during an earlier visit but never sent.
    const restored = queue?.restore() ?? [];

    const tick = () => {
      if (!attempt.ends_at) return; // the sample has no end time until it starts in the browser
      const now = Date.now();
      setClock({ now, offset });
      if (remainingMs(attempt.ends_at, offset, now) <= 0) finishRef.current();
    };
    const first = setTimeout(() => {
      if (restored.length > 0) {
        const next = [...answersRef.current];
        for (const item of restored) {
          if (!next[item.position]) continue;
          next[item.position] = { selected: item.selected, marked: item.marked, visited: true };
          timeRef.current[item.position] = Math.max(timeRef.current[item.position], item.time);
        }
        setAnswersNow(next);
      }
      tick();
    }, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
      queue?.dispose();
    };
  }, [attempt.id, attempt.server_now, attempt.ends_at, guest, setAnswersNow]);

  // Keep the page behind the exam screen from scrolling.
  useEffect(() => {
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, []);

  // ---------- changing answers and moving ----------
  const update = useCallback(
    (pos: number, change: Partial<Answer>) => {
      const nextAnswer = { ...answersRef.current[pos], ...change, visited: true };
      setAnswersNow(answersRef.current.map((x, i) => (i === pos ? nextAnswer : x)));
      if (pos === currentRef.current) commitTime();
      queueRef.current?.enqueue(itemFor(pos, nextAnswer));
    },
    [commitTime, itemFor, setAnswersNow],
  );

  const goTo = useCallback(
    (pos: number | null) => {
      if (pos === null || pos === currentRef.current || !questions[pos]) return;
      const leaving = currentRef.current;
      commitTime();
      const leftAnswer = { ...answersRef.current[leaving], visited: true };
      queueRef.current?.enqueue(itemFor(leaving, leftAnswer));
      setAnswersNow(answersRef.current.map((x, i) => (i === leaving || i === pos ? { ...x, visited: true } : x)));
      setCurrentNow(pos);
    },
    [commitTime, itemFor, questions, setAnswersNow, setCurrentNow],
  );

  const move = useCallback((m: Move) => goTo(target(questions, currentRef.current, m)), [goTo, questions]);

  const save = useCallback(() => {
    update(currentRef.current, {});
    setSavedNote(true);
    setTimeout(() => setSavedNote(false), 1500);
    const next = afterSave(questions, currentRef.current);
    if (next === null && guest) setOverlay("finish"); // newcomers may not know to look for FINISH
    goTo(next);
  }, [goTo, guest, questions, update]);

  // ---------- finishing ----------
  const finish = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setOverlay(null);
    setPhase("submitting");
    commitTime();
    const pos = currentRef.current;
    queueRef.current?.enqueue(itemFor(pos, { ...answersRef.current[pos], visited: true }));
    try {
      if (onGuestFinish) {
        await onGuestFinish(answersRef.current.map((x) => x.selected));
        return;
      }
      // send any waiting answers first (two rounds in case one was already on its way)
      await queueRef.current?.flush();
      await queueRef.current?.flush();
      const res = await fetch(`/api/attempts/${attempt.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        credentials: "same-origin",
      });
      if (!res.ok && res.status !== 404) throw new Error("submit failed");
      try {
        window.localStorage.removeItem(`exam-answers:${attempt.id}`);
      } catch {}
      window.location.replace(`/results/${attempt.id}`);
    } catch {
      finishingRef.current = false;
      setPhase("submit-failed");
    }
  }, [attempt.id, commitTime, itemFor, onGuestFinish]);

  // The timer and the save queue call this when time is up.
  useEffect(() => {
    finishRef.current = () => void finish();
  }, [finish]);

  const left = clock === null ? null : remainingMs(attempt.ends_at, clock.offset, clock.now);

  // Save time and answers when the tab is hidden or closed.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        const started = enteredAtRef.current;
        if (started > 0) timeRef.current[currentRef.current] += (performance.now() - started) / 1000;
        enteredAtRef.current = 0;
        const pos = currentRef.current;
        queueRef.current?.enqueue(itemFor(pos, answersRef.current[pos]));
        void queueRef.current?.flush({ keepalive: true });
      } else {
        enteredAtRef.current = performance.now();
        setClock((c) => (c ? { ...c, now: Date.now() } : c));
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [itemFor]);

  // Keyboard: 1–4 choose an option, arrows move.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (overlay || phase !== "running" || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" && (el as HTMLInputElement).type === "text" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (["1", "2", "3", "4"].includes(e.key)) {
        update(currentRef.current, { selected: Number(e.key) - 1 });
        e.preventDefault();
      } else if (e.key === "ArrowRight") {
        move("next");
        e.preventDefault();
      } else if (e.key === "ArrowLeft") {
        move("prev");
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlay, phase, update, move]);

  const summary = useMemo(
    () => sectionSummary(questions.map((x, i) => ({ ...x, ...answers[i] })), sections.length),
    [answers, questions, sections.length],
  );

  const disabled = (m: Move) => target(questions, current, m) === null;
  const minutes = left === null ? null : displayMinutes(left);
  const low = left !== null && isLowTime(left);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-white text-[15px] text-black" data-testid="exam-screen">
      {/* Mobile: timer pinned at the top */}
      <div className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-exam-border bg-exam-panel px-2 py-1.5 md:hidden">
        <div
          className={`rounded px-2 py-1 font-bold text-white ${low ? "bg-exam-red" : "bg-exam-timer"}`}
          title={left === null ? undefined : formatMinutesSeconds(left)}
          data-testid="timer-mobile"
        >
          {minutes ?? "--"} min <span className="text-xs font-normal">Remaining</span>
        </div>
        {guest ? <SampleNote /> : <SaveIndicator status={saveStatus} />}
      </div>

      <div className="m-1 border-4 border-double border-exam-border pb-20 md:pb-0">
        {/* Header strip */}
        <div className="grid grid-cols-2 gap-x-2 border-b-2 border-exam-border px-2 py-1 md:flex md:items-center md:justify-between">
          <span className="font-medium text-exam-green md:w-1/4" data-testid="section-name">{section?.name}</span>
          <span className="order-first col-span-2 text-center text-base font-bold text-exam-red md:order-none md:w-1/2 md:text-lg">
            {attempt.name}
          </span>
          <span className="text-right font-semibold text-exam-red md:w-1/4">{attempt.code}</span>
        </div>

        {/* Section tabs (full mocks) */}
        {sections.length > 1 && (
          <div className="flex gap-1 overflow-x-auto border-b border-exam-border bg-exam-panel px-2 py-1" role="tablist" aria-label="Sections">
            {sections.map((s) => {
              const active = s.index === q.section_index;
              return (
                <button
                  key={s.index}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => goTo(questions.find((x) => x.section_index === s.index)?.position ?? null)}
                  className={`shrink-0 rounded-sm border px-3 py-0.5 text-sm ${active ? "border-exam-border bg-exam-border text-white" : "border-exam-border/40 bg-white text-exam-border hover:bg-exam-bar"}`}
                >
                  {s.name} <span className="opacity-80">({summary[s.index]?.answered ?? 0}/{s.count})</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Question + photograph */}
        <div className="flex border-b-2 border-exam-border">
          <div className="min-w-0 flex-1 bg-exam-panel">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b-2 border-exam-border bg-exam-bar px-2 py-1.5">
              <span className="font-bold" data-testid="question-number">
                Question No : <span className="text-exam-blue">{n} of {of}</span>
              </span>
              <span className="flex items-center gap-4">
                <label className="flex cursor-pointer items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={a.marked}
                    onChange={(e) => update(current, { marked: e.target.checked })}
                    className="size-4 accent-[#7c3aed]"
                  />
                  Mark for review
                </label>
                <span className="font-bold">
                  Marks: <span className="text-exam-blue">{attempt.marks_per_question}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setCollapsed((c) => !c)}
                  aria-label={collapsed ? "Show question box" : "Hide question box"}
                  aria-expanded={!collapsed}
                  className="text-exam-button"
                >
                  <CollapseIcon collapsed={collapsed} className="size-4" />
                </button>
              </span>
            </div>
            <div className="p-2">
              <div className="font-serif text-lg">Question</div>
              {!collapsed && (
                <div
                  className="min-h-32 max-h-[45vh] overflow-y-auto border border-gray-400 bg-white p-2 font-mono whitespace-pre-wrap break-words"
                  data-testid="question-text"
                >
                  <MathText text={q.text} latex={q.has_latex} />
                </div>
              )}
            </div>
          </div>
          <div className="hidden w-44 shrink-0 border-l-2 border-exam-border bg-exam-panel p-1 md:block">
            <div className="text-sm">Photograph</div>
            <div className="mt-1 flex h-48 items-center justify-center border border-exam-red bg-white p-2 text-center text-2xl leading-tight text-gray-700">
              Your Image here
            </div>
          </div>
        </div>

        {/* Answer bar */}
        <div className="flex items-center justify-between border-b-2 border-exam-border bg-exam-bar px-2 py-1.5">
          <span>
            <span className="font-bold">Answer</span> <span className="font-semibold text-exam-blue">( Please select your correct option )</span>
          </span>
          {a.selected !== null && (
            <button type="button" onClick={() => update(current, { selected: null })} className="text-sm text-exam-blue underline">
              Clear answer
            </button>
          )}
        </div>

        {/* Options */}
        <fieldset className="space-y-2 bg-exam-panel p-2" data-testid="options">
          <legend className="sr-only">Options for question {n}</legend>
          {q.options.map((option, i) => (
            <label key={i} className="flex cursor-pointer items-center gap-3">
              <input
                type="radio"
                name={`q-${current}`}
                checked={a.selected === i}
                onChange={() => update(current, { selected: i })}
                className="ml-1 size-4 shrink-0 accent-exam-blue"
                aria-label={`Option ${i + 1}`}
              />
              <span
                className={`min-h-12 flex-1 border bg-white p-2 font-mono whitespace-pre-wrap break-words ${a.selected === i ? "border-exam-blue ring-1 ring-exam-blue" : "border-gray-400"}`}
              >
                <MathText text={option} latex={q.has_latex} />
              </span>
            </label>
          ))}
        </fieldset>

        {/* Desktop bottom bar */}
        <div className="hidden border-t-2 border-exam-border bg-exam-panel p-2 md:block">
          <div className="flex items-end justify-between gap-4">
            <div className="border border-gray-500 bg-white" data-testid="timer">
              <div className="bg-[#e8f8e8] px-2 text-[15px]">
                Start Time: <span className="text-exam-blue">{clock === null ? "" : formatClockTime(attempt.started_at)}</span>
              </div>
              <div className="flex">
                <div
                  className={`flex w-28 flex-col justify-center px-1 text-white ${low ? "bg-exam-red" : "bg-exam-timer"}`}
                  title={left === null ? undefined : formatMinutesSeconds(left)}
                >
                  <span>
                    <span className="text-3xl leading-none">{minutes ?? "--"}</span> <span className="ml-1">min</span>
                  </span>
                  <span className="text-sm">Remaining</span>
                </div>
                <div className="p-1">
                  <ClockIcon minutes={minutes ?? 0} className="size-12" />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-1">
              <ExamButton label="Save" icon={<SaveIcon className="size-6" />} onClick={save} />
              <ExamButton label="Next" icon={<NextIcon className="size-6" />} onClick={() => move("next")} disabled={disabled("next")} />
              <ExamButton label="Prev" icon={<PrevIcon className="size-6" />} onClick={() => move("prev")} disabled={disabled("prev")} />
              <ExamButton label="Review" icon={<ReviewIcon className="size-6" />} onClick={() => setOverlay("review")} />
              <ExamButton label="Next Section" icon={<NextSectionIcon className="size-6" />} onClick={() => move("next-section")} disabled={disabled("next-section")} />
              <ExamButton label="Prev Section" icon={<PrevSectionIcon className="size-6" />} onClick={() => move("prev-section")} disabled={disabled("prev-section")} />
              <ExamButton label="First" icon={<FirstIcon className="size-6" />} onClick={() => move("first")} disabled={disabled("first")} />
              <ExamButton label="Last" icon={<LastIcon className="size-6" />} onClick={() => move("last")} disabled={disabled("last")} />
              <ExamButton label="Help" icon={<HelpIcon className="size-6" />} onClick={() => setOverlay("help")} />
            </div>
          </div>
          <div className="mt-1 flex items-center justify-between text-sm">
            {guest ? <SampleNote /> : <SaveIndicator status={saveStatus} />}
            <button type="button" onClick={() => setOverlay("finish")} className="text-exam-blue underline">
              Click here to <span className="text-lg font-bold">FINISH</span> Your Test
            </button>
            <span className={`text-exam-green transition-opacity ${savedNote ? "opacity-100" : "opacity-0"}`} aria-live="polite">
              {savedNote ? "Saved" : ""}
            </span>
          </div>
        </div>

        {/* Mobile: finish link */}
        <div className="bg-exam-panel py-3 text-center md:hidden">
          <button type="button" onClick={() => setOverlay("finish")} className="text-exam-blue underline">
            Click here to <span className="text-lg font-bold">FINISH</span> Your Test
          </button>
        </div>
      </div>

      <p className="px-2 py-2 text-center text-sm text-exam-red md:pb-4">
        Practice simulation, not affiliated with NUST.
        {guest && (
          <>
            {" "}
            <Link href="/" className="font-semibold whitespace-nowrap text-exam-blue underline">
              Exit to Preptime
            </Link>
          </>
        )}
      </p>

      {/* Mobile bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 gap-1 border-t-2 border-exam-border bg-exam-panel p-1.5 md:hidden">
        <ExamButton label="Prev" icon={<PrevIcon className="size-5" />} onClick={() => move("prev")} disabled={disabled("prev")} wide />
        <ExamButton label={savedNote ? "Saved" : "Save & Next"} icon={<SaveIcon className="size-5" />} onClick={save} wide />
        <ExamButton label="Review" icon={<ReviewIcon className="size-5" />} onClick={() => setOverlay("review")} wide />
        <ExamButton label="More" icon={<MoreIcon className="size-5" />} onClick={() => setOverlay("more")} wide />
      </div>

      {overlay === "more" && (
        <Sheet title="More" onClose={() => setOverlay(null)}>
          <div className="grid grid-cols-3 gap-2">
            <ExamButton label="Next" icon={<NextIcon className="size-5" />} onClick={() => { move("next"); setOverlay(null); }} disabled={disabled("next")} wide />
            <ExamButton label="Next Section" icon={<NextSectionIcon className="size-5" />} onClick={() => { move("next-section"); setOverlay(null); }} disabled={disabled("next-section")} wide />
            <ExamButton label="Prev Section" icon={<PrevSectionIcon className="size-5" />} onClick={() => { move("prev-section"); setOverlay(null); }} disabled={disabled("prev-section")} wide />
            <ExamButton label="First" icon={<FirstIcon className="size-5" />} onClick={() => { move("first"); setOverlay(null); }} disabled={disabled("first")} wide />
            <ExamButton label="Last" icon={<LastIcon className="size-5" />} onClick={() => { move("last"); setOverlay(null); }} disabled={disabled("last")} wide />
            <ExamButton label="Help" icon={<HelpIcon className="size-5" />} onClick={() => setOverlay("help")} wide />
          </div>
          <button type="button" onClick={() => setOverlay("finish")} className="mt-4 w-full rounded bg-exam-red py-2.5 font-bold text-white">
            FINISH Your Test
          </button>
        </Sheet>
      )}

      {overlay === "review" && (
        <Sheet title="Review" onClose={() => setOverlay(null)} wide>
          <Legend />
          {sections.map((s) => (
            <div key={s.index} className="mt-4">
              <h3 className="font-bold text-exam-green">
                {s.name}{" "}
                <span className="text-sm font-normal text-gray-600">
                  ({summary[s.index]?.answered ?? 0} answered of {s.count})
                </span>
              </h3>
              <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5">
                {questions
                  .filter((x) => x.section_index === s.index)
                  .map((x) => {
                    const st = statusOf(answers[x.position]);
                    const num = numberInSection(questions, x.position).n;
                    return (
                      <button
                        key={x.position}
                        type="button"
                        onClick={() => {
                          goTo(x.position);
                          setOverlay(null);
                        }}
                        className={`relative h-10 rounded-sm border text-sm font-semibold ${STATUS_STYLE[st]} ${x.position === current ? "ring-2 ring-exam-blue ring-offset-1" : ""}`}
                        aria-label={`Question ${num}, ${STATUS_LABEL[st]}`}
                      >
                        {num}
                        {st === "answered-marked" && <span className="absolute top-0.5 right-0.5 size-2 rounded-full bg-[#7c3aed]" />}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </Sheet>
      )}

      {overlay === "help" && (
        <Sheet title="Help" onClose={() => setOverlay(null)}>
          <ul className="space-y-2 text-sm">
            <HelpRow name="Save">Keeps your answer and moves to the next question.{guest ? "" : " Answers are also saved automatically as soon as you choose an option."}</HelpRow>
            <HelpRow name="Next / Prev">Next or previous question in this section.</HelpRow>
            <HelpRow name="First / Last">First or last question of this section.</HelpRow>
            <HelpRow name="Next Section / Prev Section">Jump to the next or previous subject. You can move freely between sections; one timer runs for the whole test.</HelpRow>
            <HelpRow name="Review">Shows every question as a numbered box coloured by status. Tap a box to open that question.</HelpRow>
            <HelpRow name="Mark for review">Tick it to come back to a question later. A marked question still counts if you answered it.</HelpRow>
            <HelpRow name="Clear answer">Removes your answer to the current question.</HelpRow>
            <HelpRow name="FINISH">Ends the test and shows your result. The test also finishes by itself when the time runs out.</HelpRow>
            <HelpRow name="Keyboard">Keys 1 to 4 choose an option; the right and left arrow keys move to the next or previous question.</HelpRow>
          </ul>
          <p className="mt-3 text-sm text-gray-600">
            {guest
              ? "This is a free sample. Nothing is saved, so closing or refreshing this page starts it again."
              : "If your internet drops, keep going: your answers are kept on this device and saved when you are back online. If you close this page, you can continue from the Tests page until the time runs out."}
          </p>
        </Sheet>
      )}

      {overlay === "finish" && (
        <Sheet title="Finish your test?" onClose={() => setOverlay(null)}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-1">Section</th>
                <th className="py-1 text-right">Answered</th>
                <th className="py-1 text-right">Not answered</th>
                <th className="py-1 text-right">Marked</th>
              </tr>
            </thead>
            <tbody>
              {sections.map((s) => (
                <tr key={s.index} className="border-b">
                  <td className="py-1.5">{s.name}</td>
                  <td className="py-1.5 text-right text-exam-green">{summary[s.index]?.answered ?? 0}</td>
                  <td className="py-1.5 text-right text-exam-red">{summary[s.index]?.unanswered ?? 0}</td>
                  <td className="py-1.5 text-right">{summary[s.index]?.marked ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {summary.some((s) => s.unanswered > 0) && (
            <p className="mt-3 rounded bg-amber-50 p-2 text-sm text-amber-900" role="alert">
              You have {summary.reduce((t, s) => t + s.unanswered, 0)} unanswered question(s). There is no penalty for
              guessing unless the test says otherwise.
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setOverlay(null)} className="flex-1 rounded border border-exam-border py-2.5 font-semibold text-exam-border">
              Go back
            </button>
            <button type="button" onClick={() => void finish()} className="flex-1 rounded bg-exam-red py-2.5 font-bold text-white">
              Yes, finish test
            </button>
          </div>
        </Sheet>
      )}

      {phase !== "running" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" role="alertdialog" aria-live="assertive">
          <div className="w-full max-w-sm rounded bg-white p-5 text-center">
            {phase === "submitting" ? (
              <>
                <p className="font-bold">Submitting your test…</p>
                <p className="mt-1 text-sm text-gray-600">Please keep this page open.</p>
              </>
            ) : (
              <>
                <p className="font-bold text-exam-red">Could not submit</p>
                <p className="mt-1 text-sm text-gray-600">
                  Check your internet connection. {guest ? "Keep this page open and try again." : "Your answers are kept on this device."}
                </p>
                <button type="button" onClick={() => void finish()} className="mt-3 w-full rounded bg-exam-border py-2.5 font-semibold text-white">
                  Try again
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- small pieces ----------

function ExamButton({
  label,
  icon,
  onClick,
  disabled = false,
  wide = false,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex flex-col items-center justify-center gap-0.5 rounded-sm border text-white shadow-sm ${wide ? "h-14 w-full px-1" : "h-14 w-16"} ${
        disabled
          ? "cursor-not-allowed border-gray-400 bg-exam-button-disabled"
          : "border-blue-700 bg-gradient-to-b from-[#5b9bf8] to-exam-button hover:to-blue-600 active:to-blue-700"
      }`}
    >
      {icon}
      <span className="text-center text-[11px] leading-tight font-semibold">{label}</span>
    </button>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  const color = status === "saved" ? "text-exam-green" : status === "saving" ? "text-gray-600" : "text-exam-red";
  return (
    <span className={`text-xs ${color}`} role="status" data-testid="save-status">
      {status === "saved" ? "✓ " : ""}
      {STATUS_TEXT[status]}
    </span>
  );
}

function SampleNote() {
  return <span className="text-xs text-gray-600">Free sample, not saved</span>;
}

const STATUS_STYLE: Record<Status, string> = {
  answered: "border-green-700 bg-green-600 text-white",
  "answered-marked": "border-green-700 bg-green-600 text-white",
  marked: "border-violet-700 bg-violet-600 text-white",
  "not-answered": "border-red-700 bg-red-600 text-white",
  "not-visited": "border-gray-400 bg-white text-gray-800",
};
const STATUS_LABEL: Record<Status, string> = {
  answered: "answered",
  "answered-marked": "answered and marked for review",
  marked: "marked for review",
  "not-answered": "not answered",
  "not-visited": "not visited",
};

function Legend() {
  const items: [Status, string][] = [
    ["answered", "Answered"],
    ["not-answered", "Not answered"],
    ["not-visited", "Not visited"],
    ["marked", "Marked for review"],
  ];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {items.map(([s, label]) => (
        <span key={s} className="flex items-center gap-1.5">
          <span className={`inline-block size-4 rounded-sm border ${STATUS_STYLE[s]}`} /> {label}
        </span>
      ))}
      <span className="flex items-center gap-1.5">
        <span className="relative inline-block size-4 rounded-sm border border-green-700 bg-green-600">
          <span className="absolute top-0 right-0 size-1.5 rounded-full bg-[#7c3aed]" />
        </span>
        Answered and marked
      </span>
    </div>
  );
}

function HelpRow({ name, children }: { name: string; children: ReactNode }) {
  return (
    <li>
      <span className="font-semibold text-exam-border">{name}:</span> {children}
    </li>
  );
}

function Sheet({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40 md:items-center md:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[90vh] w-full overflow-y-auto rounded-t-lg border-2 border-exam-border bg-white md:rounded ${wide ? "md:max-w-4xl" : "md:max-w-lg"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between bg-exam-bar px-3 py-2">
          <h2 className="font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="rounded px-2 text-xl leading-none" aria-label="Close">
            ×
          </button>
        </div>
        <div className="p-3">{children}</div>
      </div>
    </div>
  );
}
