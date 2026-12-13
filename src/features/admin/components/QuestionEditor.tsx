"use client";

import { useActionState, useState } from "react";
import { MathText } from "@/components/math/MathText";
import { saveQuestionAction, setQuestionActiveAction, type FormState } from "../actions";
import type { Subject, Topic } from "../queries";
import { FieldError, InlineMessage, SmallSubmit, inputClass } from "./bits";

export type EditorValues = {
  externalId: string;
  subjectId: string;
  topicId: string;
  subtopic: string;
  difficulty: string;
  style: string;
  questionText: string;
  options: string[];
  correctOption: number | null;
  solution: string;
};

const LETTERS = ["A", "B", "C", "D"];
const LATEX = /(?<!\\)\$[^$]+(?<!\\)\$/;

/** Add or edit a question, with a live preview of how students will see it. */
export function QuestionEditor({ initial, editing, subjects, topics }: { initial: EditorValues; editing: boolean; subjects: Subject[]; topics: Topic[] }) {
  const [v, setV] = useState(initial);
  const [state, action] = useActionState<FormState, FormData>(saveQuestionAction, {});
  const set = <K extends keyof EditorValues>(k: K, value: EditorValues[K]) => setV((old) => ({ ...old, [k]: value }));
  const latex = [v.questionText, ...v.options, v.solution].some((t) => LATEX.test(t));
  const subjectTopics = topics.filter((t) => t.subject_id === v.subjectId);
  const err = state.errors ?? {};
  const optionError = err.options ?? ["0", "1", "2", "3"].map((i) => err[`options.${i}`]).find(Boolean);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form action={action} className="space-y-4" noValidate>
        {editing && <input type="hidden" name="editing" value={v.externalId} />}
        <input type="hidden" name="subjectId" value={v.subjectId} />

        <div className="grid gap-3 sm:grid-cols-2">
          {!editing && (
            <label className="block text-sm font-medium">
              Question ID <span className="font-normal text-muted">(optional)</span>
              <input
                name="externalId"
                value={v.externalId}
                onChange={(e) => set("externalId", e.target.value.toUpperCase())}
                placeholder="Leave empty for PHY-ADM-0001…"
                className={`mt-1 ${inputClass}`}
                aria-describedby="err-id"
              />
              <FieldError id="err-id" message={err.externalId} />
            </label>
          )}
          <label className="block text-sm font-medium">
            Subject
            <select
              value={v.subjectId}
              disabled={editing}
              onChange={(e) => setV((old) => ({ ...old, subjectId: e.target.value, topicId: "" }))}
              className={`mt-1 ${inputClass}`}
            >
              <option value="" disabled>
                Choose…
              </option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <FieldError message={err.subjectId} />
          </label>
          <label className="block text-sm font-medium">
            Topic
            <select name="topicId" value={v.topicId} onChange={(e) => set("topicId", e.target.value)} className={`mt-1 ${inputClass}`}>
              <option value="" disabled>
                {v.subjectId ? "Choose…" : "Choose a subject first"}
              </option>
              {subjectTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <FieldError message={err.topicId} />
          </label>
          <label className="block text-sm font-medium">
            Subtopic
            <input name="subtopic" value={v.subtopic} onChange={(e) => set("subtopic", e.target.value)} maxLength={200} className={`mt-1 ${inputClass}`} />
          </label>
          <label className="block text-sm font-medium">
            Difficulty
            <select name="difficulty" value={v.difficulty} onChange={(e) => set("difficulty", e.target.value)} className={`mt-1 ${inputClass}`}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            Style <span className="font-normal text-muted">(optional)</span>
            <input name="style" value={v.style} onChange={(e) => set("style", e.target.value)} maxLength={100} className={`mt-1 ${inputClass}`} />
          </label>
        </div>

        <div>
          <label htmlFor="questionText" className="block text-sm font-medium">
            Question
          </label>
          <textarea
            id="questionText"
            name="questionText"
            value={v.questionText}
            onChange={(e) => set("questionText", e.target.value)}
            rows={4}
            maxLength={5000}
            aria-describedby="questionText-hint"
            className={`mt-1 font-mono ${inputClass}`}
          />
          <p id="questionText-hint" className="text-xs text-muted">Write maths between dollar signs, e.g. $x^2 + \frac{1}{2}$.</p>
          <FieldError message={err.questionText} />
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Options (tick the correct one)</legend>
          <div className="mt-1 space-y-2">
            {v.options.map((o, i) => (
              <div key={i} className="flex items-start gap-2">
                <label className="mt-2 flex items-center gap-1 text-sm font-semibold">
                  <input
                    type="radio"
                    name="correctOption"
                    value={i}
                    checked={v.correctOption === i}
                    onChange={() => set("correctOption", i)}
                    aria-label={`Option ${LETTERS[i]} is correct`}
                  />
                  {LETTERS[i]}
                </label>
                <textarea
                  name={`option${i}`}
                  value={o}
                  onChange={(e) => set("options", v.options.map((x, j) => (j === i ? e.target.value : x)))}
                  rows={1}
                  maxLength={1000}
                  aria-label={`Option ${LETTERS[i]}`}
                  className={`font-mono ${inputClass}`}
                />
              </div>
            ))}
          </div>
          <FieldError message={optionError} />
          <FieldError message={err.correctOption} />
        </fieldset>

        <label className="block text-sm font-medium">
          Solution
          <textarea name="solution" value={v.solution} onChange={(e) => set("solution", e.target.value)} rows={3} maxLength={5000} className={`mt-1 font-mono ${inputClass}`} />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <SmallSubmit>{editing ? "Save as a new version" : "Add question"}</SmallSubmit>
          <InlineMessage state={state} />
        </div>
        {editing && (
          <p className="text-xs text-muted">
            Saving keeps the old version for tests already taken; new tests use the new one.
          </p>
        )}
      </form>

      <section aria-label="Preview" className="lg:sticky lg:top-4 lg:self-start">
        <h2 className="text-sm font-semibold text-muted">Preview</h2>
        <div className="mt-2 rounded-card border border-line bg-surface p-4" data-testid="preview">
          <div className="whitespace-pre-wrap break-words">
            {v.questionText ? <MathText text={v.questionText} latex={latex} /> : <span className="text-subtle">The question appears here.</span>}
          </div>
          <ul className="mt-3 space-y-2">
            {v.options.map((o, i) => (
              <li key={i} className={`flex gap-2 rounded-control border px-3 py-2 ${v.correctOption === i ? "border-green-600 bg-green-50" : "border-line"}`}>
                <span className="font-semibold">{LETTERS[i]}.</span>
                <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">
                  <MathText text={o} latex={latex} />
                </span>
                {v.correctOption === i && <span className="text-xs font-medium text-green-800">✓ Correct</span>}
              </li>
            ))}
          </ul>
          {v.solution && (
            <div className="mt-3 rounded-control bg-canvas p-3 text-sm">
              <p className="font-semibold">Solution</p>
              <div className="mt-1 whitespace-pre-wrap text-muted">
                <MathText text={v.solution} latex={latex} />
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/** Turn a question off (not used in new tests) or back on. */
export function ActiveToggle({ externalId, active }: { externalId: string; active: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(setQuestionActiveAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="externalId" value={externalId} />
      <input type="hidden" name="active" value={active ? "false" : "true"} />
      <SmallSubmit variant={active ? "secondary" : "primary"} pending="Saving…">
        {active ? "Deactivate" : "Activate again"}
      </SmallSubmit>
      <InlineMessage state={state} />
    </form>
  );
}
