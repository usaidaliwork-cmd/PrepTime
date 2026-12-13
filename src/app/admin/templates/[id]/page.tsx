import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { DeleteTemplateForm, TemplateBuilder } from "@/features/admin/components/TemplateBuilder";
import { getTemplateById } from "@/features/admin/queries";
import { builderOptions } from "@/features/admin/templateData";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Edit test" };

export default function EditTemplatePage({ params, searchParams }: PageProps<"/admin/templates/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-line" />}>
      <EditTemplate params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditTemplate({
  params,
  searchParams,
}: {
  params: PageProps<"/admin/templates/[id]">["params"];
  searchParams: PageProps<"/admin/templates/[id]">["searchParams"];
}) {
  await requireAdmin();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const [t, { subjects, products }] = await Promise.all([getTemplateById(id), builderOptions()]);
  if (!t) notFound();
  const initial = {
    slug: t.slug, code: t.code, name: t.name, description: t.description, type: t.type,
    duration_minutes: t.duration_minutes, sections: t.sections, marking_scheme: t.marking_scheme,
    is_published: t.is_published, is_free: t.is_free, required_product: t.required_product ?? null, sort_order: t.sort_order,
  };
  return (
    <>
      <Link href="/admin/templates" className="text-sm font-medium text-brand-700 hover:underline">
        ← Tests
      </Link>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">{t.name}</h1>
        {t.is_published && (
          <Link href={`/tests/${t.slug}`} className="text-sm font-semibold text-brand-700 hover:underline">
            See it as a student →
          </Link>
        )}
      </div>
      {saved && (
        <p role="status" className="mt-3 rounded-control border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">
          Saved.
        </p>
      )}
      <Card className="mt-4">
        <TemplateBuilder key={t.updated_at} id={t.id} subjects={subjects} products={products} initial={initial} />
      </Card>
      <Card className="mt-6">
        <h2 className="font-semibold">Delete this test</h2>
        <p className="mt-1 text-sm text-muted">Students&apos; past results stay. To hide it for a while instead, untick Published.</p>
        <div className="mt-3">
          <DeleteTemplateForm id={t.id} name={t.name} />
        </div>
      </Card>
    </>
  );
}
