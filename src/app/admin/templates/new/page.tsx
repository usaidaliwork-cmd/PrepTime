import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { TemplateBuilder } from "@/features/admin/components/TemplateBuilder";
import { builderOptions } from "@/features/admin/templateData";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Create a test" };

export default function NewTemplatePage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-line" />}>
      <NewTemplate />
    </Suspense>
  );
}

async function NewTemplate() {
  await requireAdmin();
  const { subjects, products } = await builderOptions();
  return (
    <>
      <Link href="/admin/templates" className="text-sm font-medium text-brand-700 hover:underline">
        ← Tests
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Create a test</h1>
      <Card className="mt-4">
        <TemplateBuilder
          id={null}
          subjects={subjects}
          products={products}
          initial={{
            slug: "",
            code: "",
            name: "",
            description: "",
            type: "subject",
            duration_minutes: 30,
            sections: [{ subject: subjects[0]?.slug ?? "", count: 30, topics: null, topic_distribution: null, difficulty_mix: { easy: 40, medium: 50, hard: 10 } }],
            marking_scheme: { correct: 1, wrong: 0, unanswered: 0 },
            is_published: false,
            is_free: true,
            required_product: null,
            sort_order: 10,
          }}
        />
      </Card>
    </>
  );
}
