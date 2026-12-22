import { PageHeader } from "./PageHeader";

/** Simple layout for text pages (about, privacy, terms). */
export function TextPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <article>
      <PageHeader title={title} width="max-w-3xl">
        {updated && <p className="text-sm">Last updated {updated}</p>}
      </PageHeader>
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 leading-relaxed [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li]:marker:text-brand-600 [&_ul]:space-y-2">
        {children}
      </div>
    </article>
  );
}
