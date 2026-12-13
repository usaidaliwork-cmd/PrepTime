import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { inputClass } from "@/features/admin/components/bits";
import { QuestionList } from "@/features/admin/components/QuestionList";
import { QUESTION_PAGE_SIZE, listQuestions, listSubjects, listTopics, type QuestionFilters } from "@/features/admin/queries";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Questions" };

export default function QuestionsPage({ searchParams }: PageProps<"/admin/questions">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-line" />}>
      <Questions searchParams={searchParams} />
    </Suspense>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

async function Questions({ searchParams }: { searchParams: PageProps<"/admin/questions">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const [subjects, topics] = await Promise.all([listSubjects(), listTopics()]);

  // filters from the address bar; anything unexpected is ignored
  const subject = isUuid(one(sp.subject)) ? one(sp.subject) : "";
  const topic = isUuid(one(sp.topic)) ? one(sp.topic) : "";
  const difficulty = ["easy", "medium", "hard"].includes(one(sp.difficulty)) ? one(sp.difficulty) : "";
  const status = (["active", "inactive"].includes(one(sp.status)) ? one(sp.status) : "all") as QuestionFilters["status"];
  const q = one(sp.q).slice(0, 200);
  const hasSubtopic = typeof sp.subtopic === "string";
  const subtopic = hasSubtopic ? one(sp.subtopic).slice(0, 200) : undefined;
  const page = Math.min(Math.max(1, Number(one(sp.page)) || 1), 10_000);

  const { rows, total } = await listQuestions({ subject, topic, subtopic, difficulty, status, q, page });
  const pages = Math.max(1, Math.ceil(total / QUESTION_PAGE_SIZE));
  const link = (p: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ subject, topic, difficulty, status: status === "all" ? "" : status, q })) if (v) params.set(k, v);
    if (hasSubtopic) params.set("subtopic", subtopic ?? "");
    params.set("page", String(p));
    return `/admin/questions?${params}`;
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Questions</h1>
        <div className="flex gap-2">
          <ButtonLink href="/admin/import" variant="secondary">
            Bulk import
          </ButtonLink>
          <ButtonLink href="/admin/questions/new">Add a question</ButtonLink>
        </div>
      </div>

      <form method="get" className="mt-4 grid gap-2 sm:grid-cols-[2fr_1fr_1.5fr_1fr_1fr_auto]" aria-label="Filter questions">
        <input name="q" defaultValue={q} placeholder="Search by ID (PHY-VC-10) or text" aria-label="Search" className={inputClass} />
        <select name="subject" defaultValue={subject} aria-label="Subject" className={inputClass}>
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select name="topic" defaultValue={topic} aria-label="Topic" className={inputClass}>
          <option value="">All topics</option>
          {subjects.map((s) => (
            <optgroup key={s.id} label={s.name}>
              {topics.filter((t) => t.subject_id === s.id).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <select name="difficulty" defaultValue={difficulty} aria-label="Difficulty" className={inputClass}>
          <option value="">Any level</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
        <select name="status" defaultValue={status} aria-label="Status" className={inputClass}>
          <option value="all">Active and off</option>
          <option value="active">Active only</option>
          <option value="inactive">Deactivated only</option>
        </select>
        <button type="submit" className="rounded-control bg-ink px-4 py-2 text-sm font-semibold text-white">
          Filter
        </button>
      </form>
      {hasSubtopic && (
        <p className="mt-2 text-sm">
          Only subtopic <strong>{subtopic || "(none)"}</strong> ·{" "}
          <Link href={`/admin/questions?topic=${topic}`} className="text-brand-700 underline">
            show the whole topic
          </Link>
        </p>
      )}

      <p className="mt-3 text-sm text-muted" role="status">
        {total.toLocaleString("en-GB")} question{total === 1 ? "" : "s"}
        {pages > 1 ? ` · page ${Math.min(page, pages)} of ${pages}` : ""}
      </p>
      <QuestionList rows={rows} subjects={subjects} topics={topics} />

      {pages > 1 && (
        <nav className="mt-4 flex justify-between text-sm" aria-label="Pages">
          {page > 1 ? <Link href={link(page - 1)} className="font-semibold text-brand-700">← Previous</Link> : <span />}
          {page < pages ? <Link href={link(page + 1)} className="font-semibold text-brand-700">Next →</Link> : <span />}
        </nav>
      )}
    </>
  );
}
