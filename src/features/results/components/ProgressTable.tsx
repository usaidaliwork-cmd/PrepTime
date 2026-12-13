"use client";

import { useMemo, useState } from "react";
import { REAL_TEST_SECONDS_PER_QUESTION, formatSeconds, type Status, type Trend } from "../analysis";
import { AccuracyBar, Sparkline, StatusBadge, TrendLabel } from "./bits";
import { PracticeTopicButton } from "./PracticeTopicButton";

export type ProgressRow = {
  key: string;
  topicId: string;
  name: string;
  subtopic: string;
  subjectId: string;
  subject: string;
  attempted: number;
  accuracy: number;
  status: Status;
  trend: Trend | null;
  series: number[];
  avgSeconds: number;
  subtopics: ProgressRow[];
};

type Sort = "weakest" | "strongest" | "most" | "name";

const STATUS_ORDER: Record<Status, number> = { weak: 0, okay: 1, strong: 2, "not-enough-data": 3 };

function sortRows(rows: ProgressRow[], sort: Sort): ProgressRow[] {
  const copy = [...rows];
  switch (sort) {
    case "weakest":
      // topics without enough data go last, whatever their accuracy
      return copy.sort((a, b) => (a.status === "not-enough-data" ? 1 : 0) - (b.status === "not-enough-data" ? 1 : 0) || a.accuracy - b.accuracy || b.attempted - a.attempted);
    case "strongest":
      return copy.sort((a, b) => (a.status === "not-enough-data" ? 1 : 0) - (b.status === "not-enough-data" ? 1 : 0) || b.accuracy - a.accuracy || b.attempted - a.attempted);
    case "most":
      return copy.sort((a, b) => b.attempted - a.attempted);
    case "name":
      return copy.sort((a, b) => a.name.localeCompare(b.name));
  }
}

/** The topic progress list: sortable (weakest first by default) and filterable by subject. */
export function ProgressTable({ rows, subjects }: { rows: ProgressRow[]; subjects: { id: string; name: string }[] }) {
  const [subject, setSubject] = useState("all");
  const [sort, setSort] = useState<Sort>("weakest");
  const shown = useMemo(
    () => sortRows(rows.filter((r) => subject === "all" || r.subjectId === subject), sort),
    [rows, subject, sort],
  );
  const counts = useMemo(() => {
    const c: Record<Status, number> = { weak: 0, okay: 0, strong: 0, "not-enough-data": 0 };
    for (const r of rows.filter((r) => subject === "all" || r.subjectId === subject)) c[r.status]++;
    return c;
  }, [rows, subject]);

  return (
    <>
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="subject-filter" className="block text-xs font-medium text-muted">
            Subject
          </label>
          <select id="subject-filter" value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-1 rounded-control border border-line bg-surface px-3 py-2 text-sm">
            <option value="all">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sort" className="block text-xs font-medium text-muted">
            Sort by
          </label>
          <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="mt-1 rounded-control border border-line bg-surface px-3 py-2 text-sm">
            <option value="weakest">Weakest first</option>
            <option value="strongest">Strongest first</option>
            <option value="most">Most practised</option>
            <option value="name">Name</option>
          </select>
        </div>
        <p className="ml-auto flex flex-wrap gap-2 text-xs" aria-label="Summary">
          {(Object.keys(STATUS_ORDER) as Status[]).map((s) =>
            counts[s] > 0 ? (
              <span key={s} className="flex items-center gap-1">
                <StatusBadge status={s} /> {counts[s]}
              </span>
            ) : null,
          )}
        </p>
      </div>

      <ul className="mt-4 space-y-3">
        {shown.map((r) => (
          <li key={r.key} className="rounded-card border border-line bg-surface p-4 shadow-card" data-testid="progress-topic">
            <TopicLine row={r} />
            {r.subtopics.length > 0 && (
              <details className="group mt-3">
                <summary className="cursor-pointer list-none text-sm font-medium text-brand-700">
                  <span aria-hidden className="inline-block transition group-open:rotate-90">▸</span> {r.subtopics.length} subtopic
                  {r.subtopics.length === 1 ? "" : "s"}
                </summary>
                <ul className="mt-2 space-y-3 border-l-2 border-line pl-3">
                  {sortRows(r.subtopics, sort).map((s) => (
                    <li key={s.key}>
                      <TopicLine row={s} small />
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function TopicLine({ row, small = false }: { row: ProgressRow; small?: boolean }) {
  const slow = row.avgSeconds > REAL_TEST_SECONDS_PER_QUESTION;
  return (
    <div className="grid gap-x-4 gap-y-2 sm:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={small ? "text-sm font-medium" : "font-semibold"}>{small ? row.subtopic : row.name}</h3>
          <StatusBadge status={row.status} />
          {!small && <span className="text-xs text-muted">{row.subject}</span>}
        </div>
        <div className="mt-2 grid max-w-xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 text-sm sm:grid-cols-[10rem_auto_auto]">
          <AccuracyBar value={row.accuracy} />
          <span className="text-xs text-muted">{row.attempted} answered</span>
          <span className="flex items-center gap-2">
            <Sparkline values={row.series} />
            <TrendLabel trend={row.trend} />
          </span>
        </div>
        <p className="mt-1 text-xs text-muted">
          Average time {formatSeconds(row.avgSeconds)} per question{" "}
          <span className={slow ? "text-warning" : "text-success"}>
            ({slow ? "slower than" : "within"} the real test&apos;s {REAL_TEST_SECONDS_PER_QUESTION} s)
          </span>
        </p>
      </div>
      <div className="sm:self-center">
        <PracticeTopicButton topicId={row.topicId} subtopic={row.subtopic} label={small ? "Practice" : "Practice this topic"} />
      </div>
    </div>
  );
}
