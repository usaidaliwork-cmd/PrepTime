"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { startFocusPracticeAction, type FocusState } from "../actions";

/** Starts a 15-question practice on one topic (or subtopic). */
export function PracticeTopicButton({ topicId, subtopic = "", label = "Practice this topic" }: { topicId: string; subtopic?: string; label?: string }) {
  const [state, action] = useActionState<FocusState, FormData>(startFocusPracticeAction, {});
  return (
    <form action={action} className="inline-flex flex-col items-start">
      <input type="hidden" name="topicId" value={topicId} />
      <input type="hidden" name="subtopic" value={subtopic} />
      <Submit label={label} />
      {state.message && (
        <span role="alert" className="mt-1 text-xs text-danger">
          {state.message}
        </span>
      )}
    </form>
  );
}

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-control border border-brand-600 px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-brand-700 hover:bg-brand-50 disabled:opacity-60"
    >
      {pending ? "Preparing…" : label}
    </button>
  );
}
