import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/features/auth/session";
import { PracticeForm } from "@/features/tests/components/StartForms";
import { listOpenAttempts, listSubjectsWithTopics, listTemplates, type TemplateSummary } from "@/features/tests/queries";

export const metadata: Metadata = { title: "Tests" };

export default function TestsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold">Tests</h1>
      <p className="mt-1 text-muted">Timed tests on the same screen layout as the computer-based NUST test.</p>
      <Suspense fallback={<ListSkeleton />}>
        <TestsContent />
      </Suspense>
    </div>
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
        <section className="mt-6" aria-labelledby="open-heading">
          <h2 id="open-heading" className="text-lg font-semibold">Continue where you left off</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {open.map((a) => (
              <Card key={a.id} className="flex items-center justify-between gap-3 border-accent-400">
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

      <TemplateSection title="Full mock tests" templates={mocks} />
      <TemplateSection title="Subject tests" templates={subjectTests} />

      <section className="mt-8" aria-labelledby="practice-heading">
        <h2 id="practice-heading" className="text-lg font-semibold">Topic practice</h2>
        <p className="text-sm text-muted">Choose a subject, the topics you want, how many questions and how hard.</p>
        <Card className="mt-3">
          {subjects.length > 0 ? <PracticeForm subjects={subjects} /> : <p className="text-muted">No subjects available yet.</p>}
        </Card>
      </section>
    </>
  );
}

function TemplateSection({ title, templates }: { title: string; templates: TemplateSummary[] }) {
  if (templates.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {templates.map((t) => (
          <Link key={t.id} href={`/tests/${t.slug}`} className="group block">
            <Card className="h-full transition group-hover:border-brand-500">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold group-hover:text-brand-700">{t.name}</h3>
                <span className="shrink-0 rounded bg-canvas px-2 py-0.5 text-xs font-medium text-muted">{t.code}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{t.description}</p>
              <p className="mt-3 text-sm font-medium">
                {t.sections.reduce((n, s) => n + s.count, 0)} questions · {t.duration_minutes} minutes
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </section>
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
