import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/features/auth/session";
import { accuracySeries, averageSeconds, percent, topicStatus, trendOf } from "@/features/results/analysis";
import { ProgressTable, type ProgressRow } from "@/features/results/components/ProgressTable";
import { getTopicProgress } from "@/features/results/queries";
import type { TopicStat } from "@/features/results/types";

export const metadata: Metadata = { title: "Topic progress" };

export default function ProgressPage() {
  return (
    <>
      <PageHeader title="Topic progress" width="max-w-5xl">
        Built from all your tests and practice. Strong is 80% or more, Okay 60–79%, Weak below 60%.
      </PageHeader>
    <div className="mx-auto max-w-5xl px-4 pb-12">
      <Suspense fallback={<div className="mt-6 h-96 animate-pulse rounded-card bg-line" />}>
        <Progress />
      </Suspense>
    </div>
    </>
  );
}

function toRow(stat: TopicStat, base: { topicId: string; name: string; subjectId: string; subject: string }): Omit<ProgressRow, "subtopics"> {
  return {
    ...base,
    key: `${stat.topic_id}:${stat.subtopic}`,
    subtopic: stat.subtopic,
    attempted: stat.attempted,
    accuracy: percent(stat.correct, stat.attempted),
    status: topicStatus(stat.attempted, stat.correct),
    trend: trendOf(stat.history),
    series: accuracySeries(stat.history),
    avgSeconds: averageSeconds(stat.total_time_seconds, stat.attempted),
  };
}

async function Progress() {
  await requireUser("/progress");
  const { subjects, topics } = await getTopicProgress();

  if (topics.length === 0) {
    return (
      <Card className="mt-6 text-center">
        <p className="font-semibold">Nothing here yet</p>
        <p className="mt-1 text-sm text-muted">Answer some questions in a test or practice and your topics will appear here.</p>
        <ButtonLink href="/tests" className="mt-4">
          Start a test
        </ButtonLink>
      </Card>
    );
  }

  const rows: ProgressRow[] = topics.map((t) => {
    const base = { topicId: t.topicId, name: t.topic, subjectId: t.subjectId, subject: t.subject };
    return { ...toRow(t.stat, base), subtopics: t.subtopics.map((s) => ({ ...toRow(s, base), subtopics: [] })) };
  });

  return <ProgressTable rows={rows} subjects={subjects} />;
}
