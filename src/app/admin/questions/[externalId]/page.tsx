import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { ActiveToggle, QuestionEditor } from "@/features/admin/components/QuestionEditor";
import { getQuestion, listSubjects, listTopics } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/session";
import { formatDateTime } from "@/features/results/format";

export const metadata: Metadata = { title: "Edit question" };

const LETTERS = ["A", "B", "C", "D"];

export default function EditQuestionPage({ params, searchParams }: PageProps<"/admin/questions/[externalId]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-line" />}>
      <EditQuestion params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditQuestion({
  params,
  searchParams,
}: {
  params: PageProps<"/admin/questions/[externalId]">["params"];
  searchParams: PageProps<"/admin/questions/[externalId]">["searchParams"];
}) {
  await requireAdmin();
  const { externalId } = await params;
  const { saved } = await searchParams;
  const [q, subjects, topics] = await Promise.all([getQuestion(decodeURIComponent(externalId)), listSubjects(), listTopics()]);
  if (!q) notFound();
  const accuracy = q.stats.answered ? Math.round((100 * q.stats.correct) / q.stats.answered) : null;

  return (
    <>
      <Link href="/admin/questions" className="text-sm font-medium text-brand-700 hover:underline">
        ← Questions
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{q.external_id}</h1>
        <span className="text-sm text-muted">version {q.version}</span>
        {q.is_active ? <span className="text-sm text-success">● Active</span> : <span className="text-sm text-muted">○ Deactivated</span>}
      </div>
      {saved && (
        <p role="status" className="mt-3 rounded-control border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">
          {saved === "same" ? "Nothing changed, so no new version was made." : `Saved as version ${saved}.`}
        </p>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Card className="py-3">
          <p className="text-sm text-muted">Answers in finished tests</p>
          <p className="text-xl font-bold">{q.stats.answered}</p>
          <p className="text-xs text-muted">
            {accuracy === null ? "No answers yet" : `${accuracy}% correct · picks ${q.stats.picks.map((n, i) => `${LETTERS[i]} ${n}`).join(", ")}`}
          </p>
        </Card>
        <Card className="py-3">
          <p className="text-sm text-muted">Versions</p>
          <ul className="text-xs text-muted">
            {q.versions.map((v) => (
              <li key={v.version}>
                v{v.version} · {v.source === "admin" ? "edited here" : "imported"} · {formatDateTime(v.created_at)}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="py-3">
          <p className="mb-2 text-sm text-muted">{q.is_active ? "Shown in new tests" : "Not shown in new tests"}</p>
          <ActiveToggle externalId={q.external_id} active={q.is_active} />
        </Card>
      </div>

      <div className="mt-6">
        <QuestionEditor
          key={`${q.external_id}-${q.version}`}
          editing
          subjects={subjects}
          topics={topics}
          initial={{
            externalId: q.external_id,
            subjectId: q.subject_id,
            topicId: q.topic_id,
            subtopic: q.subtopic,
            difficulty: q.difficulty,
            style: q.style ?? "",
            questionText: q.question_text,
            options: q.options,
            correctOption: q.correct_option,
            solution: q.solution,
          }}
        />
      </div>
    </>
  );
}
