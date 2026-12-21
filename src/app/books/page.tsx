import { ButtonLink } from "@/components/ui/Button";
import { BookDownloads } from "@/features/books/BookDownloads";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Free NET Books: 7,000+ MCQs with Solutions (PDF)",
  description:
    "Free PDF books for NUST Entry Test (NET) Engineering: 7,000+ chapter-wise practice MCQs in Maths, Physics and English with a study guide, plus a book of worked solutions.",
  path: "/books",
  image: "/books/opengraph-image",
});

export default function BooksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <p className="mb-2 text-sm font-semibold tracking-wide text-brand-700 uppercase">Free download</p>
      <h1 className="text-3xl font-bold">Books for NET Engineering</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Two free PDFs that work as a pair: one has the questions, the other shows how to solve them. No sign-up needed.
      </p>

      <BookDownloads />

      <p className="mt-6 text-sm text-muted">
        These are practice questions written in the style of the test, not official NUST papers.
      </p>

      <div className="mt-8 flex flex-col items-start gap-4 rounded-card border border-brand-200 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">Finished a chapter? Test it</h2>
          <p className="mt-1 text-sm text-muted">Take a timed test on the same topic and see your score and weak areas.</p>
        </div>
        <ButtonLink href="/tests" size="lg" className="shrink-0">
          Practise now
        </ButtonLink>
      </div>
    </div>
  );
}
