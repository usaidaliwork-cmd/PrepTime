"use client";

import { useActionState, useState } from "react";
import { deleteTemplateAction, saveTemplateAction, type FormState } from "../actions";
import { TEMPLATE_TYPES, type TemplateInput } from "../schemas";
import { FieldError, InlineMessage, SmallSubmit, fieldClass, inputClass } from "./bits";

type Section = TemplateInput["sections"][number];
type SubjectOption = { slug: string; name: string; topics: { name: string; weight: number }[] };

const TYPE_LABEL: Record<(typeof TEMPLATE_TYPES)[number], string> = {
  full_mock: "Full mock",
  subject: "Subject test",
  topic: "Topic test",
  custom: "Custom",
};

/** Old templates store the mix as fractions (0.4); show percentages. */
export function mixAsPercent(mix: Partial<Section["difficulty_mix"]>): Section["difficulty_mix"] {
  const m = { easy: mix.easy ?? 0, medium: mix.medium ?? 0, hard: mix.hard ?? 0 };
  const sum = m.easy + m.medium + m.hard;
  if (sum > 0 && sum <= 1.0001) return { easy: Math.round(m.easy * 100), medium: Math.round(m.medium * 100), hard: Math.round(m.hard * 100) };
  return m;
}

const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

export function TemplateBuilder({ id, initial, subjects, products }: { id: string | null; initial: TemplateInput; subjects: SubjectOption[]; products: { slug: string; name: string }[] }) {
  const [t, setT] = useState<TemplateInput>({ ...initial, sections: initial.sections.map((s) => ({
      ...s,
      topics: s.topics ?? null,
      topic_distribution: s.topic_distribution ?? null,
      difficulty_mix: mixAsPercent(s.difficulty_mix ?? {}),
    })),
  });
  const [state, action] = useActionState<FormState, FormData>(saveTemplateAction, {});
  const err = state.errors ?? {};
  const set = <K extends keyof TemplateInput>(k: K, v: TemplateInput[K]) => setT((o) => ({ ...o, [k]: v }));
  const setSection = (i: number, patch: Partial<Section>) => set("sections", t.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const total = t.sections.reduce((n, s) => n + (Number.isFinite(s.count) ? s.count : 0), 0);
  const subjectOf = (slug: string) => subjects.find((s) => s.slug === slug);

  return (
    <form action={action} className="space-y-6" noValidate>
      <input type="hidden" name="id" value={id ?? ""} />
      <input type="hidden" name="payload" value={JSON.stringify(t)} />

      <fieldset className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <legend className="mb-2 font-semibold">Basics</legend>
        <label className="block text-sm font-medium">
          Name
          <input value={t.name} onChange={(e) => set("name", e.target.value)} maxLength={120} className={`mt-1 ${inputClass}`} />
          <FieldError message={err.name} />
        </label>
        <label className="block text-sm font-medium">
          Web address (slug)
          <input value={t.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} maxLength={80} placeholder="physics-test-2" className={`mt-1 ${inputClass}`} />
          <FieldError message={err.slug} />
        </label>
        <label className="block text-sm font-medium">
          Code on the exam screen
          <input value={t.code} onChange={(e) => set("code", e.target.value.toUpperCase())} maxLength={20} placeholder="PHY-02" className={`mt-1 ${inputClass}`} />
          <FieldError message={err.code} />
        </label>
        <label className="block text-sm font-medium">
          Type
          <select value={t.type} onChange={(e) => set("type", e.target.value as TemplateInput["type"])} className={`mt-1 ${inputClass}`}>
            {TEMPLATE_TYPES.map((x) => (
              <option key={x} value={x}>
                {TYPE_LABEL[x]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Time (minutes)
          <input type="number" min={1} max={600} value={Number.isFinite(t.duration_minutes) ? t.duration_minutes : ""} onChange={(e) => set("duration_minutes", num(e.target.value))} className={`mt-1 ${inputClass}`} />
          <FieldError message={err.duration_minutes} />
          {total > 0 && Number.isFinite(t.duration_minutes) && (
            <span className="text-xs font-normal text-muted">{Math.round((t.duration_minutes * 60) / total)} seconds per question (the real test: 54)</span>
          )}
        </label>
        <label className="block text-sm font-medium">
          Order in the list
          <input type="number" min={0} value={Number.isFinite(t.sort_order) ? t.sort_order : ""} onChange={(e) => set("sort_order", num(e.target.value))} className={`mt-1 ${inputClass}`} />
          <FieldError message={err.sort_order} />
        </label>
        <label className="block text-sm font-medium sm:col-span-2 lg:col-span-3">
          Description (shown to students)
          <textarea value={t.description} onChange={(e) => set("description", e.target.value)} maxLength={1000} rows={2} className={`mt-1 ${inputClass}`} />
        </label>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-semibold">
          Sections <span className="text-sm font-normal text-muted">· {total} questions in total</span>
        </legend>
        <FieldError message={err.sections} />
        <div className="space-y-4">
          {t.sections.map((s, i) => {
            const subject = subjectOf(s.subject);
            const allTopics = subject?.topics ?? [];
            const included = s.topics ?? allTopics.map((x) => x.name);
            const e = (k: string) => err[`sections.${i}.${k}`];
            return (
              <div key={i} className="rounded-card border border-line p-4" data-testid="template-section">
                <div className="flex flex-wrap items-end gap-3">
                  <label className="text-sm font-medium">
                    Subject
                    <select
                      value={s.subject}
                      onChange={(ev) => setSection(i, { subject: ev.target.value, topics: null, topic_distribution: null })}
                      className={`mt-1 ${inputClass}`}
                    >
                      <option value="">Choose…</option>
                      {subjects.map((x) => (
                        <option key={x.slug} value={x.slug}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                    <FieldError message={e("subject")} />
                  </label>
                  <label className="w-28 text-sm font-medium">
                    Questions
                    <input type="number" min={1} max={300} value={Number.isFinite(s.count) ? s.count : ""} onChange={(ev) => setSection(i, { count: num(ev.target.value) })} className={`mt-1 ${inputClass}`} />
                    <FieldError message={e("count")} />
                  </label>
                  {(["easy", "medium", "hard"] as const).map((d) => (
                    <label key={d} className="w-24 text-sm font-medium capitalize">
                      {d} %
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={Number.isFinite(s.difficulty_mix[d]) ? s.difficulty_mix[d] : ""}
                        onChange={(ev) => setSection(i, { difficulty_mix: { ...s.difficulty_mix, [d]: num(ev.target.value) } })}
                        className={`mt-1 ${inputClass}`}
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={() => set("sections", t.sections.filter((_, j) => j !== i))}
                    disabled={t.sections.length === 1}
                    className="ml-auto text-sm text-danger underline disabled:opacity-40"
                  >
                    Remove section
                  </button>
                </div>
                <FieldError message={e("difficulty_mix")} />
                <p className="mt-1 text-xs text-muted">
                  The bank has only about 5% hard questions; if a level runs short, the test is topped up from the other levels.
                </p>

                {subject && (
                  <div className="mt-3 grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-sm font-medium">Topics</p>
                      <label className="mt-1 flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={s.topics === null}
                          onChange={(ev) => setSection(i, { topics: ev.target.checked ? null : allTopics.map((x) => x.name), topic_distribution: null })}
                        />
                        All topics of {subject.name}
                      </label>
                      {s.topics !== null && (
                        <ul className="mt-2 max-h-52 space-y-1 overflow-y-auto rounded-control border border-line p-2 text-sm">
                          {allTopics.map((x) => (
                            <li key={x.name}>
                              <label className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={s.topics!.includes(x.name)}
                                  onChange={(ev) => {
                                    const topics = ev.target.checked ? [...s.topics!, x.name] : s.topics!.filter((n) => n !== x.name);
                                    const dist = s.topic_distribution
                                      ? Object.fromEntries(Object.entries(s.topic_distribution).filter(([n]) => topics.includes(n)))
                                      : null;
                                    setSection(i, { topics, topic_distribution: dist });
                                  }}
                                />
                                {x.name}
                              </label>
                            </li>
                          ))}
                        </ul>
                      )}
                      <FieldError message={e("topics")} />
                    </div>
                    <div>
                      <p className="text-sm font-medium">How many questions per topic</p>
                      <label className="mt-1 flex items-center gap-2 text-sm">
                        <input type="radio" checked={s.topic_distribution === null} onChange={() => setSection(i, { topic_distribution: null })} />
                        {s.topics === null ? "Use each topic's default weight (from Topics)" : "Equal share for each chosen topic"}
                      </label>
                      <label className="mt-1 flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          checked={s.topic_distribution !== null}
                          onChange={() =>
                            setSection(i, {
                              topic_distribution: Object.fromEntries(allTopics.filter((x) => included.includes(x.name)).map((x) => [x.name, x.weight])),
                            })
                          }
                        />
                        Custom weights
                      </label>
                      {s.topic_distribution && (
                        <ul className="mt-2 max-h-52 space-y-1 overflow-y-auto rounded-control border border-line p-2 text-sm">
                          {included.map((name) => (
                            <li key={name} className="flex items-center justify-between gap-2">
                              <span>{name}</span>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                step="0.1"
                                aria-label={`Weight of ${name}`}
                                value={s.topic_distribution![name] ?? 0}
                                onChange={(ev) => setSection(i, { topic_distribution: { ...s.topic_distribution!, [name]: num(ev.target.value) || 0 } })}
                                className={`${fieldClass} w-24 py-1`}
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                      <FieldError message={e("topic_distribution")} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() =>
            set("sections", [...t.sections, { subject: "", count: 20, topics: null, topic_distribution: null, difficulty_mix: { easy: 40, medium: 50, hard: 10 } }])
          }
          disabled={t.sections.length >= 10}
          className="mt-3 rounded-control border border-line px-3 py-2 text-sm font-semibold hover:bg-canvas"
        >
          + Add a section
        </button>
      </fieldset>

      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="mb-2 font-semibold">Marking</legend>
        {(["correct", "wrong", "unanswered"] as const).map((k) => (
          <label key={k} className="block text-sm font-medium">
            Marks for {k === "correct" ? "a correct answer" : k === "wrong" ? "a wrong answer" : "no answer"}
            <input
              type="number"
              step="0.25"
              value={Number.isFinite(t.marking_scheme[k]) ? t.marking_scheme[k] : ""}
              onChange={(e) => set("marking_scheme", { ...t.marking_scheme, [k]: num(e.target.value) })}
              className={`mt-1 ${inputClass}`}
            />
            <FieldError message={err[`marking_scheme.${k}`]} />
          </label>
        ))}
        <p className="text-xs text-muted sm:col-span-3">For negative marking, use a value like -0.25 for a wrong answer.</p>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">Visibility and access</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={t.is_published} onChange={(e) => set("is_published", e.target.checked)} />
          Published (students can see and take it)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={t.is_free} onChange={(e) => set("is_free", e.target.checked)} />
          Free
        </label>
        {!t.is_free && (
          <label className="block max-w-sm text-sm font-medium">
            Product needed to take it
            <select value={t.required_product ?? ""} onChange={(e) => set("required_product", e.target.value || null)} className={`mt-1 ${inputClass}`}>
              <option value="">Choose…</option>
              {products.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
            {products.length === 0 && <span className="text-xs font-normal text-warning">No products exist yet: payments come later, so keep tests free for now.</span>}
            <FieldError message={err.required_product} />
          </label>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <SmallSubmit>{id ? "Save changes" : "Create test"}</SmallSubmit>
        <InlineMessage state={state} />
      </div>
      {id && <p className="text-xs text-muted">Changes apply to new attempts. Tests already started keep the old settings.</p>}
    </form>
  );
}

export function DeleteTemplateForm({ id, name }: { id: string; name: string }) {
  const [state, action] = useActionState<FormState, FormData>(deleteTemplateAction, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="text-sm">
        <span className="block text-xs text-muted">Type DELETE to delete &quot;{name}&quot;</span>
        <input name="confirm" autoComplete="off" className={inputClass} />
      </label>
      <SmallSubmit variant="danger" pending="Deleting…">
        Delete test
      </SmallSubmit>
      <InlineMessage state={state} />
    </form>
  );
}
