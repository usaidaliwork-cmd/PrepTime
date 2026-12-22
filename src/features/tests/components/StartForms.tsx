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
    <form action={action} className="space-y-7">
      <FormMessage message={state.message} />

      <div>
        <fieldset>
          <legend className="text-sm font-semibold">Subject</legend>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-control bg-canvas p-1 ring-1 ring-line sm:inline-grid sm:min-w-96">
            {subjects.map((s) => (
              <label
                key={s.id}
                className="cursor-pointer rounded-md px-2 py-2.5 text-center text-sm font-semibold text-muted transition-colors hover:text-ink has-checked:bg-brand-700 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600"
              >
                <input
                  type="radio"
                  name="subjectId"
                  value={s.id}
                  checked={subjectId === s.id}
                  onChange={() => {
                    setSubjectId(s.id);
                    setChosen(new Set());
                  }}
                  className="sr-only"
                />
                {s.name}
              </label>
            ))}
          </div>
        </fieldset>
        {state.fieldErrors?.subjectId && <p className="mt-1 text-sm text-danger">{state.fieldErrors.subjectId}</p>}
      </div>

      <fieldset>
        <legend className="text-sm font-semibold">
          Topics <span className="font-normal text-muted">{chosen.size > 0 ? `(${chosen.size} chosen)` : "(tap the ones you want, or none for a mix of all)"}</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {subject?.topics.map((t) => (
            <label key={t.id} className="cursor-pointer rounded-full border border-field/70 px-3.5 py-2 text-sm font-medium transition-colors hover:border-brand-600 has-checked:border-brand-700 has-checked:bg-brand-50 has-checked:text-brand-800 has-checked:ring-1 has-checked:ring-brand-700 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600">
              <input
                type="checkbox"
                name="topicIds"
                value={t.id}
                checked={chosen.has(t.id)}
                onChange={() => toggle(t.id)}
                className="sr-only"
              />
              {t.name}
            </label>
          ))}
        </div>
        {state.fieldErrors?.topicIds && <p className="mt-1 text-sm text-danger">{state.fieldErrors.topicIds}</p>}
      </fieldset>

      <div className="grid gap-7 sm:grid-cols-2 sm:gap-10">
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
          <select id="difficulty" name="difficulty" defaultValue="mixed" className="mt-1 w-full rounded-control border border-field bg-surface px-3 py-2.5">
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
