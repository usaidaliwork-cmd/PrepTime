"use client";

import { useActionState, useMemo, useState } from "react";
import { FormMessage } from "@/components/ui/FormMessage";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { startPracticeAction, startTestAction, type PracticeState, type StartState } from "../actions";
import { DIFFICULTIES } from "../schemas";

/** The "Start test" button on a test's instructions page. */
export function StartTestForm({ templateId, resume }: { templateId: string; resume: boolean }) {
  const [state, action] = useActionState<StartState, FormData>(startTestAction, {});
  return (
    <form action={action} className="space-y-3">
      <FormMessage message={state.message} />
      <input type="hidden" name="templateId" value={templateId} />
      <SubmitButton className="w-full sm:w-auto" pendingText={resume ? "Opening…" : "Preparing your test…"}>
        {resume ? "Resume test" : "Start test"}
      </SubmitButton>
    </form>
  );
}

type Subject = { id: string; name: string; topics: { id: string; name: string }[] };

const DIFFICULTY_LABEL: Record<(typeof DIFFICULTIES)[number], string> = {
  mixed: "Mixed (like the real test)",
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

/** Build your own topic practice: subject, topics, number of questions, difficulty. */
export function PracticeForm({ subjects }: { subjects: Subject[] }) {
  const [state, action] = useActionState<PracticeState, FormData>(startPracticeAction, {});
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [count, setCount] = useState(20);
  const subject = useMemo(() => subjects.find((s) => s.id === subjectId), [subjects, subjectId]);

  const toggle = (id: string) =>
    setChosen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <form action={action} className="space-y-5">
      <FormMessage message={state.message} />

      <div>
        <label htmlFor="subjectId" className="block text-sm font-semibold">
          Subject
        </label>
        <select
          id="subjectId"
          name="subjectId"
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value);
            setChosen(new Set());
          }}
          className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2.5"
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {state.fieldErrors?.subjectId && <p className="mt-1 text-sm text-danger">{state.fieldErrors.subjectId}</p>}
      </div>

      <fieldset>
        <legend className="text-sm font-semibold">
          Topics <span className="font-normal text-muted">(none ticked = all topics)</span>
        </legend>
        <div className="mt-2 grid max-h-64 gap-1 overflow-y-auto rounded-control border border-line p-2 sm:grid-cols-2">
          {subject?.topics.map((t) => (
            <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-canvas">
              <input
                type="checkbox"
                name="topicIds"
                value={t.id}
                checked={chosen.has(t.id)}
                onChange={() => toggle(t.id)}
                className="size-4 accent-brand-600"
              />
              <span className="text-sm">{t.name}</span>
            </label>
          ))}
        </div>
        {state.fieldErrors?.topicIds && <p className="mt-1 text-sm text-danger">{state.fieldErrors.topicIds}</p>}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="count" className="block text-sm font-semibold">
            Number of questions: <span className="text-brand-700">{count}</span>
          </label>
          <input
            id="count"
            name="count"
            type="range"
            min={5}
            max={50}
            step={5}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="mt-3 w-full accent-brand-600"
          />
          <p className="mt-1 text-xs text-muted">Time allowed: {Math.ceil((count * 54) / 60)} minutes (54 seconds per question, like the real test)</p>
          {state.fieldErrors?.count && <p className="mt-1 text-sm text-danger">{state.fieldErrors.count}</p>}
        </div>
        <div>
          <label htmlFor="difficulty" className="block text-sm font-semibold">
            Difficulty
          </label>
          <select id="difficulty" name="difficulty" defaultValue="mixed" className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2.5">
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABEL[d]}
              </option>
            ))}
          </select>
          {state.fieldErrors?.difficulty && <p className="mt-1 text-sm text-danger">{state.fieldErrors.difficulty}</p>}
        </div>
      </div>

      <SubmitButton className="w-full sm:w-auto" pendingText="Preparing your test…">
        Start practice
      </SubmitButton>
    </form>
  );
}
