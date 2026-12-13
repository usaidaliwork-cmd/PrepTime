"use client";

import { useActionState } from "react";
import { createTopicAction, mergeTopicsAction, moveSubtopicAction, updateTopicAction, type FormState } from "../actions";
import { InlineMessage, SmallSubmit, fieldClass, inputClass } from "./bits";

type Option = { id: string; name: string };

export function AddTopicForm({ subjectId }: { subjectId: string }) {
  const [state, action] = useActionState<FormState, FormData>(createTopicAction, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="subjectId" value={subjectId} />
      <label className="text-sm">
        <span className="block text-xs text-muted">New topic</span>
        <input name="name" required maxLength={120} className={inputClass} />
      </label>
      <label className="w-24 text-sm">
        <span className="block text-xs text-muted">Weight %</span>
        <input name="weight" type="number" min={0} max={100} step="0.001" defaultValue={0} className={inputClass} />
      </label>
      <SmallSubmit variant="secondary">Add</SmallSubmit>
      <InlineMessage state={state} />
    </form>
  );
}

export function EditTopicForm({ topicId, name, weight }: { topicId: string; name: string; weight: number }) {
  const [state, action] = useActionState<FormState, FormData>(updateTopicAction, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-2" aria-label={`Edit ${name}`}>
      <input type="hidden" name="topicId" value={topicId} />
      <label className="text-sm">
        <span className="block text-xs text-muted">Name</span>
        <input name="name" defaultValue={name} required maxLength={120} className={inputClass} />
      </label>
      <label className="w-28 text-sm">
        <span className="block text-xs text-muted">Weight in mocks %</span>
        <input name="weight" type="number" min={0} max={100} step="0.001" defaultValue={weight} className={inputClass} />
      </label>
      <SmallSubmit>Save</SmallSubmit>
      <InlineMessage state={state} />
    </form>
  );
}

export function MergeTopicForm({ topicId, name, others }: { topicId: string; name: string; others: Option[] }) {
  const [state, action] = useActionState<FormState, FormData>(mergeTopicsAction, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Merge "${name}" into the chosen topic? All its questions and students' stats move there and "${name}" is removed.`)) e.preventDefault();
      }}
      className="flex flex-wrap items-end gap-2"
    >
      <input type="hidden" name="fromId" value={topicId} />
      <label className="text-sm">
        <span className="block text-xs text-muted">Merge into</span>
        <select name="intoId" required defaultValue="" className={inputClass}>
          <option value="" disabled>
            Choose a topic…
          </option>
          {others.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <SmallSubmit variant="secondary" pending="Merging…">
        Merge
      </SmallSubmit>
      <InlineMessage state={state} />
    </form>
  );
}

export function MoveSubtopicForm({ fromId, subtopic, topics }: { fromId: string; subtopic: string; topics: Option[] }) {
  const [state, action] = useActionState<FormState, FormData>(moveSubtopicAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2" aria-label={`Move ${subtopic || "questions without a subtopic"}`}>
      <input type="hidden" name="fromId" value={fromId} />
      <input type="hidden" name="subtopic" value={subtopic} />
      <select name="toId" required defaultValue="" aria-label="Move to topic" className={`${fieldClass} w-48 py-1.5`}>
        <option value="" disabled>
          Move to…
        </option>
        {topics.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
      <input name="newSubtopic" placeholder="Rename (optional)" aria-label="New subtopic name" maxLength={200} className={`${fieldClass} w-40 py-1.5`} />
      <SmallSubmit variant="secondary" pending="Moving…">
        Move
      </SmallSubmit>
      <InlineMessage state={state} />
    </form>
  );
}
