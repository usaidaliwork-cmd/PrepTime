import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { listAllTemplates } from "@/features/admin/queries";
import { totalQuestions } from "@/features/admin/schemas";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Tests" };

export default function TemplatesPage({ searchParams }: PageProps<"/admin/templates">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-line" />}>
      <Templates searchParams={searchParams} />
    </Suspense>
  );
}

async function Templates({ searchParams }: { searchParams: PageProps<"/admin/templates">["searchParams"] }) {
  await requireAdmin();
  const [{ deleted }, templates] = await Promise.all([searchParams, listAllTemplates()]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Tests</h1>
        <ButtonLink href="/admin/templates/new">Create a test</ButtonLink>
      </div>
      {deleted && (
        <p role="status" className="mt-3 rounded-control border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">
          Test deleted. Students&apos; past results are kept.
        </p>
      )}
      <Card className="mt-4 overflow-x-auto p-0">
        <table className="w-full min-w-[40rem] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-muted">
              <th className="px-4 py-3 font-medium">Test</th>
              <th className="px-4 py-3 font-medium">Questions · time</th>
              <th className="px-4 py-3 font-medium">Marking</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {templates.map((t) => (
              <tr key={t.id} className="border-b border-line last:border-0" data-testid="template-row">
                <td className="px-4 py-3">
                  <Link href={`/admin/templates/${t.id}`} className="font-medium text-brand-700 hover:underline">
                    {t.name}
                  </Link>
                  <p className="text-xs text-muted">
                    {t.code} · /tests/{t.slug}
                  </p>
                </td>
                <td className="px-4 py-3">
                  {totalQuestions(t)} in {t.duration_minutes} min
                  <p className="text-xs text-muted">{t.sections.map((s) => `${s.subject} ${s.count}`).join(" · ")}</p>
                </td>
                <td className="px-4 py-3 text-xs">
                  +{t.marking_scheme.correct} / {t.marking_scheme.wrong} / {t.marking_scheme.unanswered}
                </td>
                <td className="px-4 py-3">
                  {t.is_published ? <span className="text-success">● Published</span> : <span className="text-muted">○ Hidden</span>}
                  <p className="text-xs text-muted">{t.is_free ? "Free" : `Paid (${t.required_product})`}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
