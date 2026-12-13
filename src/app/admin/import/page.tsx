import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { ImportForm } from "@/features/admin/components/ImportForm";
import { listSubjects } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Bulk import" };

export default function ImportPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-line" />}>
      <Import />
    </Suspense>
  );
}

async function Import() {
  await requireAdmin();
  const subjects = await listSubjects();
  return (
    <>
      <h1 className="text-2xl font-bold">Bulk import</h1>
      <p className="mt-1 max-w-2xl text-muted">
        Upload questions in the bank&apos;s JSON format or as a CSV file. You see a report first; nothing is saved until you press
        Import. Re-importing is safe: unchanged questions are skipped, changed ones become a new version, and questions edited here are
        never overwritten.
      </p>
      <Card className="mt-4">
        <ImportForm subjects={subjects} />
      </Card>
      <Card className="mt-4 text-sm">
        <h2 className="font-semibold">File formats</h2>
        <p className="mt-2">
          <strong>JSON:</strong> a list of questions like{" "}
          <code className="rounded bg-canvas px-1 text-xs">
            {`{"id": "PHY-OP-1001", "topic": "Optics", "subtopic": "Lenses", "difficulty": "easy", "question": "…", "options": ["…","…","…","…"], "answer": "B", "solution": "…"}`}
          </code>
        </p>
        <p className="mt-2">
          <strong>CSV:</strong> a header row with the columns{" "}
          <code className="rounded bg-canvas px-1 text-xs">id, topic, subtopic, difficulty, style, question, option_a, option_b, option_c, option_d, answer, solution</code>{" "}
          (any order). Save from Excel or Google Sheets as &quot;CSV UTF-8&quot; so maths symbols survive.
        </p>
        <p className="mt-2 text-muted">IDs must start with the subject&apos;s code (MATH-, PHY-, ENG-). The answer is A, B, C or D.</p>
      </Card>
    </>
  );
}
