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

const SUMMARY: Status[] = ["weak", "okay", "strong", "not-enough-data"];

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
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Summary">
        {SUMMARY.map((s) => (
          <li key={s} className="rounded-card border border-line bg-surface p-4 shadow-card">
            <p className="text-3xl font-bold tracking-tight tabular-nums">{counts[s]}</p>
            <p className="mt-1">
              <StatusBadge status={s} />
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="subject-filter" className="block text-xs font-medium text-muted">
            Subject
          </label>
          <select id="subject-filter" value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-1 rounded-control border border-field bg-surface px-3 py-2 text-sm">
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
          <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="mt-1 rounded-control border border-field bg-surface px-3 py-2 text-sm">
            <option value="weakest">Weakest first</option>
            <option value="strongest">Strongest first</option>
            <option value="most">Most practised</option>
            <option value="name">Name</option>
          </select>
        </div>
      </div>

      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {shown.map((r) => (
          <li key={r.key} className="px-4 py-4 sm:px-6" data-testid="progress-topic">
            <TopicLine row={r} />
            {r.subtopics.length > 0 && (
              <details className="group mt-1.5">
                <summary className="cursor-pointer list-none text-sm font-medium text-brand-700">
                  <span aria-hidden className="inline-block transition group-open:rotate-90">▸</span> {r.subtopics.length} subtopic
                  {r.subtopics.length === 1 ? "" : "s"}
                </summary>
                <ul className="mt-2 space-y-4 border-l-2 border-brand-200 py-1 pl-4">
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
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1fr)_11rem_8rem_auto] md:gap-x-6">
      <div className="min-w-0">
        <h3 className={small ? "text-sm font-medium" : "font-semibold"}>{small ? row.subtopic : row.name}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <StatusBadge status={row.status} />
          {!small && <span>{row.subject}</span>}
        </p>
      </div>
      <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto">
        <AccuracyBar value={row.accuracy} className="text-sm font-semibold" />
        <p className="mt-0.5 text-xs text-muted">
          {row.attempted} answered,{" "}
          <span className={slow ? "text-warning" : undefined} title={`The real test gives ${REAL_TEST_SECONDS_PER_QUESTION} s per question`}>
            {formatSeconds(row.avgSeconds)} each{slow ? " (slow)" : ""}
          </span>
        </p>
      </div>
      <div className={`col-span-2 items-center gap-2 md:col-span-1 md:flex md:flex-col md:items-start md:gap-0 ${row.trend ? "flex" : "hidden"}`}>
        {row.trend && <Sparkline values={row.series} />}
        {row.trend && <TrendLabel trend={row.trend} />}
      </div>
      <div className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto">
        <PracticeTopicButton topicId={row.topicId} subtopic={row.subtopic} label="Practice" srSuffix={small ? undefined : " this topic"} />
      </div>
    </div>
  );
}
