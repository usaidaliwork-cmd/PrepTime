"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { moveQuestionsAction, type FormState } from "../actions";
import type { QuestionRow, Subject, Topic } from "../queries";
import { InlineMessage, SmallSubmit, inputClass } from "./bits";

/** The question table, with ticks to move several questions to another topic at once. */
export function QuestionList({ rows, subjects, topics }: { rows: QuestionRow[]; subjects: Subject[]; topics: Topic[] }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [state, action] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await moveQuestionsAction(prev, formData);
    if (result.ok) setPicked(new Set());
    return result;
  }, {});
  const subjectName = new Map(subjects.map((s) => [s.id, s.name]));
  const topicName = new Map(topics.map((t) => [t.id, t.name]));
  const pickedSubjects = new Set(rows.filter((r) => picked.has(r.external_id)).map((r) => r.subject_id));
  const targets = topics.filter((t) => pickedSubjects.size === 1 && pickedSubjects.has(t.subject_id));
  const all = rows.length > 0 && rows.every((r) => picked.has(r.external_id));

  const toggle = (id: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      {picked.size > 0 && (
        <form action={action} className="sticky top-0 z-10 mt-3 flex flex-wrap items-end gap-2 rounded-card border border-brand-200 bg-brand-50 p-3" aria-label="Move questions">
          {[...picked].map((id) => (
            <input key={id} type="hidden" name="ids" value={id} />
          ))}
          <p className="w-full text-sm font-medium sm:w-auto sm:self-center">{picked.size} selected</p>
          {pickedSubjects.size > 1 ? (
            <p className="text-sm text-danger">Pick questions of one subject to move them.</p>
          ) : (
            <>
              <label className="text-sm">
                <span className="block text-xs text-muted">Move to topic</span>
                <select name="topicId" required defaultValue="" className={inputClass}>
                  <option value="" disabled>
                    Choose…
                  </option>
                  {targets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <span className="block text-xs text-muted">New subtopic (empty = keep)</span>
                <input name="subtopic" maxLength={200} className={inputClass} />
              </label>
              <SmallSubmit pending="Moving…">Move</SmallSubmit>
            </>
          )}
          <button type="button" onClick={() => setPicked(new Set())} className="text-sm text-muted underline">
            Clear
          </button>
          <div className="w-full">
            <InlineMessage state={state} />
          </div>
        </form>
      )}
      {picked.size === 0 && state.message && (
        <div className="mt-3">
          <InlineMessage state={state} />
        </div>
      )}

      <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[48rem] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-muted">
              <th className="w-10 px-3 py-2">
                <input
                  type="checkbox"
                  aria-label="Select all on this page"
                  checked={all}
                  onChange={() => setPicked(all ? new Set() : new Set(rows.map((r) => r.external_id)))}
                />
              </th>
              <th className="py-2 font-medium">ID</th>
              <th className="py-2 font-medium">Question</th>
              <th className="py-2 font-medium">Topic › subtopic</th>
              <th className="py-2 font-medium">Level</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.external_id} className="border-b border-line last:border-0 hover:bg-canvas" data-testid="question-row">
                <td className="px-3 py-2">
                  <input type="checkbox" aria-label={`Select ${r.external_id}`} checked={picked.has(r.external_id)} onChange={() => toggle(r.external_id)} />
                </td>
                <td className="py-2 pr-3 whitespace-nowrap">
                  <Link href={`/admin/questions/${r.external_id}`} className="font-medium text-brand-700 hover:underline">
                    {r.external_id}
                  </Link>
                  {r.version > 1 && <span className="ml-1 text-xs text-muted">v{r.version}</span>}
                </td>
                <td className="max-w-md py-2 pr-3">
                  <p className="line-clamp-2">{r.question_text}</p>
                </td>
                <td className="py-2 pr-3 text-xs">
                  <span className="text-muted">{subjectName.get(r.subject_id)} · </span>
                  {topicName.get(r.topic_id)}
                  {r.subtopic && <span className="text-muted"> › {r.subtopic}</span>}
                </td>
                <td className="py-2 pr-3 capitalize">{r.difficulty}</td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {r.is_active ? <span className="text-success">● Active</span> : <span className="text-muted">○ Off</span>}
                  {r.source === "admin" && <span className="ml-1 text-xs text-muted">(edited)</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
