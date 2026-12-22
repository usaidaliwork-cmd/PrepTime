import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/features/auth/session";
import { Icon } from "@/components/ui/Icon";
import { PracticeForm } from "@/features/tests/components/StartForms";
import { listOpenAttempts, listSubjectsWithTopics, listTemplates, type TemplateSummary } from "@/features/tests/queries";

export const metadata: Metadata = { title: "Tests" };

export default function TestsPage() {
  return (
    <>
      <PageHeader title="Tests">Timed tests on the same screen layout as the computer-based NUST test.</PageHeader>
    <div className="mx-auto max-w-6xl px-4 pb-12">
      <Suspense fallback={<ListSkeleton />}>
        <TestsContent />
      </Suspense>
    </div>
    </>
  );
}

async function TestsContent() {
  await requireUser("/tests");
  const [templates, subjects, open] = await Promise.all([listTemplates(), listSubjectsWithTopics(), listOpenAttempts()]);
  const mocks = templates.filter((t) => t.type === "full_mock");
  const subjectTests = templates.filter((t) => t.type !== "full_mock");

  return (
    <>
      {open.length > 0 && (
        <section className="mt-8" aria-labelledby="open-heading">
          <h2 id="open-heading" className="text-xl font-semibold">Continue where you left off</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {open.map((a) => (
              <Card key={a.id} className="flex items-center justify-between gap-3 border-accent-400 bg-accent-400/10">
                <div>
                  <p className="font-semibold">{a.name}</p>
                  <p className="text-sm text-muted">
                    Time runs until {new Date(a.ends_at).toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" })} (Pakistan time)
                  </p>
                </div>
                <Link href={`/tests/attempt/${a.id}`} className="shrink-0 rounded-control bg-accent-500 px-4 py-2 font-semibold text-ink hover:bg-accent-400">
                  Resume
                </Link>
              </Card>
            ))}
          </div>
        </section>
      )}

      <TemplateSection title="Full mock tests" templates={mocks} big />
      <TemplateSection title="Subject tests" templates={subjectTests} />

      <section id="practice" className="mt-10 scroll-mt-20" aria-labelledby="practice-heading">
        <h2 id="practice-heading" className="text-xl font-semibold">Topic practice</h2>
        <p className="mt-1 text-muted">Choose a subject, the topics you want, how many questions and how hard.</p>
        <Card className="mt-4 sm:p-7">
          {subjects.length > 0 ? <PracticeForm subjects={subjects} /> : <p className="text-muted">No subjects available yet.</p>}
        </Card>
      </section>
    </>
  );
}

const SUBJECT_BAR: Record<string, { name: string; color: string }> = {
  mathematics: { name: "Maths", color: "bg-brand-600" },
  physics: { name: "Physics", color: "bg-sky-600" },
  english: { name: "English", color: "bg-accent-500" },
};

function TemplateSection({ title, templates, big = false }: { title: string; templates: TemplateSummary[]; big?: boolean }) {
  if (templates.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className={`mt-4 grid gap-4 sm:grid-cols-2 ${big ? "" : "lg:grid-cols-3"}`}>
        {templates.map((t) => {
          const total = t.sections.reduce((n, s) => n + s.count, 0);
          return (
            <Link key={t.id} href={`/tests/${t.slug}`} className="group flex flex-col rounded-card border border-line bg-surface p-5 shadow-card transition hover:border-brand-600 hover:shadow-lg sm:p-6">
              <h3 className={`font-semibold tracking-tight ${big ? "text-2xl" : "text-lg"}`}>{t.name}</h3>
              <p className="mt-1 text-sm text-muted">{t.description}</p>
              <dl className="mt-5 flex gap-8">
                <Stat value={total} label="questions" />
                <Stat value={t.duration_minutes} label="minutes" />
              </dl>
              {t.sections.length > 1 && (
                <div className="mt-5">
                  <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full">
                    {t.sections.map((s, i) => (
                      <span key={i} className={SUBJECT_BAR[s.subject]?.color ?? "bg-field"} style={{ width: `${(s.count / total) * 100}%` }} />
                    ))}
                  </div>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                    {t.sections.map((s, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <span aria-hidden className={`size-2 rounded-full ${SUBJECT_BAR[s.subject]?.color ?? "bg-field"}`} />
                        {SUBJECT_BAR[s.subject]?.name ?? s.subject} {s.count}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-semibold text-brand-700">
                See instructions <Icon name="arrow" className="size-4 transition group-hover:translate-x-1 motion-reduce:transform-none" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-3xl font-bold tracking-tight tabular-nums">{value}</dd>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="mt-8 grid min-h-svh content-start gap-3 sm:grid-cols-2" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-card bg-line" />
      ))}
    </div>
  );
}
