import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/features/auth/session";
import { StartTestForm } from "@/features/tests/components/StartForms";
import { getSubjectNames, getTemplateBySlug, listOpenAttempts } from "@/features/tests/queries";

export const metadata: Metadata = { title: "Test instructions" };

export default function TestInstructionsPage({ params }: PageProps<"/tests/[slug]">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/tests" className="text-sm font-medium text-brand-700 hover:underline">
        ← All tests
      </Link>
      <Suspense fallback={<div className="mt-4 h-72 animate-pulse rounded-card bg-line" />}>
        <Instructions params={params} />
      </Suspense>
    </div>
  );
}

async function Instructions({ params }: { params: PageProps<"/tests/[slug]">["params"] }) {
  const { slug } = await params;
  await requireUser(`/tests/${slug}`);
  const [template, open, subjectNames] = await Promise.all([
    getTemplateBySlug(slug),
    listOpenAttempts(),
    getSubjectNames(),
  ]);
  if (!template) notFound();
  const resume = open.some((a) => a.template_id === template.id);
  const marking = template.marking_scheme;
  const total = template.sections.reduce((n, s) => n + s.count, 0);

  return (
    <Card className="mt-4 sm:p-8">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-3xl font-bold">{template.name}</h1>
        <span className="rounded bg-canvas px-2 py-1 text-xs font-medium text-muted">{template.code}</span>
      </div>
      <p className="mt-1 text-muted">{template.description}</p>

      <table className="mt-5 w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-muted">
            <th className="py-2 font-medium">Section</th>
            <th className="py-2 text-right font-medium">Questions</th>
          </tr>
        </thead>
        <tbody>
          {template.sections.map((s, i) => (
            <tr key={i} className="border-b border-line">
              <td className="py-2">{subjectNames[s.subject] ?? s.subject}</td>
              <td className="py-2 text-right">{s.count}</td>
            </tr>
          ))}
          <tr className="font-semibold">
            <td className="py-2">Total</td>
            <td className="py-2 text-right">{total}</td>
          </tr>
        </tbody>
      </table>

      <h2 className="mt-8 text-xl font-semibold">Before you start</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-muted marker:text-brand-600">
        <li>
          You have <strong className="text-ink">{template.duration_minutes} minutes</strong> for the whole test. The timer keeps
          running if you leave the page.
        </li>
        <li>
          Marking: +{marking.correct ?? 1} for a correct answer,{" "}
          {marking.wrong ? `${marking.wrong} for a wrong answer` : "no negative marking for wrong answers"}.
        </li>
        <li>Your answers are saved automatically, even if your internet drops for a while.</li>
        <li>You can move freely between questions and sections, and mark questions to review later.</li>
        <li>The test finishes by itself when the time runs out.</li>
      </ul>

      <div className="mt-6">
        <StartTestForm templateId={template.id} resume={resume} />
      </div>
    </Card>
  );
}
