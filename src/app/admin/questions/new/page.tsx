import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { QuestionEditor } from "@/features/admin/components/QuestionEditor";
import { listSubjects, listTopics } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Add a question" };

export default function NewQuestionPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-line" />}>
      <NewQuestion />
    </Suspense>
  );
}

async function NewQuestion() {
  await requireAdmin();
  const [subjects, topics] = await Promise.all([listSubjects(), listTopics()]);
  return (
    <>
      <Link href="/admin/questions" className="text-sm font-medium text-brand-700 hover:underline">
        ← Questions
      </Link>
      <h1 className="mt-2 mb-4 text-2xl font-bold">Add a question</h1>
      <QuestionEditor
        editing={false}
        subjects={subjects}
        topics={topics}
        initial={{ externalId: "", subjectId: "", topicId: "", subtopic: "", difficulty: "medium", style: "", questionText: "", options: ["", "", "", ""], correctOption: null, solution: "" }}
      />
    </>
  );
}
