import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { AddTopicForm, EditTopicForm, MergeTopicForm, MoveSubtopicForm } from "@/features/admin/components/TopicForms";
import { listSubjects, listSubtopicCounts, listTopics } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Topics" };

export default function TopicsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-line" />}>
      <Topics />
    </Suspense>
  );
}

async function Topics() {
  await requireAdmin();
  const [subjects, topics, counts] = await Promise.all([listSubjects(), listTopics(), listSubtopicCounts()]);
  return (
    <>
      <h1 className="text-2xl font-bold">Topics</h1>
      <p className="mt-1 max-w-3xl text-muted">
        Rename a topic, change its share of a full mock, merge two topics, or move a subtopic&apos;s questions to the right topic. Tests
        that name a topic are updated automatically. Tests already taken keep their old labels.
      </p>
      {subjects.map((s) => {
        const own = topics.filter((t) => t.subject_id === s.id);
        const totalWeight = own.reduce((n, t) => n + t.default_weight, 0);
        return (
          <Card key={s.id} className="mt-6" data-testid={`subject-${s.slug}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">{s.name}</h2>
              <p className={`text-sm ${Math.abs(totalWeight - 100) > 0.5 ? "text-warning" : "text-muted"}`}>
                Weights add up to {Math.round(totalWeight * 10) / 10}%{Math.abs(totalWeight - 100) > 0.5 ? " (they are scaled to 100% when a mock is made)" : ""}
              </p>
            </div>
            <div className="mt-3 divide-y divide-line">
              {own.map((t) => {
                const subs = counts.filter((c) => c.topic_id === t.id).sort((a, b) => a.subtopic.localeCompare(b.subtopic));
                const n = subs.reduce((x, c) => x + c.n, 0);
                const others = own.filter((o) => o.id !== t.id);
                return (
                  <details key={t.id} className="group py-2" data-testid="topic-row">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1">
                      <span aria-hidden className="text-subtle transition group-open:rotate-90">▸</span>
                      <span className="font-medium">{t.name}</span>
                      <span className="text-sm text-muted">
                        {n} question{n === 1 ? "" : "s"} · {subs.length} subtopic{subs.length === 1 ? "" : "s"} · weight {t.default_weight}%
                      </span>
                    </summary>
                    <div className="mt-3 ml-5 space-y-4">
                      <EditTopicForm topicId={t.id} name={t.name} weight={t.default_weight} />
                      {others.length > 0 && <MergeTopicForm topicId={t.id} name={t.name} others={others} />}
                      {subs.length > 0 && (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[40rem] text-sm">
                            <thead>
                              <tr className="border-b border-line text-left text-muted">
                                <th className="py-1.5 font-medium">Subtopic</th>
                                <th className="py-1.5 text-right font-medium">Questions</th>
                                <th className="py-1.5 pl-4 font-medium">Move all of them</th>
                              </tr>
                            </thead>
                            <tbody>
                              {subs.map((c) => (
                                <tr key={c.subtopic} className="border-b border-line last:border-0">
                                  <td className="py-1.5">
                                    <Link
                                      href={`/admin/questions?topic=${t.id}&subtopic=${encodeURIComponent(c.subtopic)}`}
                                      className="text-brand-700 hover:underline"
                                    >
                                      {c.subtopic || "(no subtopic)"}
                                    </Link>
                                  </td>
                                  <td className="py-1.5 text-right tabular-nums">
                                    {c.n}
                                    {c.inactive > 0 && <span className="text-xs text-muted"> ({c.inactive} off)</span>}
                                  </td>
                                  <td className="py-1.5 pl-4">
                                    <MoveSubtopicForm fromId={t.id} subtopic={c.subtopic} topics={own.map((o) => ({ id: o.id, name: o.name }))} />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <AddTopicForm subjectId={s.id} />
            </div>
          </Card>
        );
      })}
    </>
  );
}
