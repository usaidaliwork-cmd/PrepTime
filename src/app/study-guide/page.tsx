import { pageMetadata } from "@/lib/seo";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";

/** The PDF lives in public/downloads (the chapter-wise NET study guide). */
const PDF_PATH = "/downloads/preptime-formula-guide.pdf";

export const metadata = pageMetadata({
  title: "NET Study Guide: Free Chapter-wise PDF",
  description:
    "Free printable NET Engineering study guide: every FSc Maths and Physics chapter with its importance, key topics and essential formulas, plus English tips.",
  path: "/study-guide",
  image: "/study-guide/opengraph-image",
});

const SUBJECTS = [
  {
    name: "Mathematics",
    text: "All 21 FSc Part I and II chapters, from complex numbers and trigonometry to calculus, conic sections and vectors, plus matric basics.",
  },
  {
    name: "Physics",
    text: "All 21 FSc Part I and II chapters, from measurements and motion to electricity, magnetism and nuclear physics.",
  },
  {
    name: "English",
    text: "Synonyms, antonyms, analogies, spelling, grammar and reading comprehension: word roots, patterns and common traps.",
  },
];

export default function StudyGuidePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <p className="mb-2 text-sm font-semibold tracking-wide text-brand-700 uppercase">Free download</p>
      <h1 className="text-3xl font-bold">NET study guide</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Every Maths and Physics chapter from FSc Part I and II, plus English, on 11 printable A4 pages: key topics, the formulas that actually come up and the common traps. Every chapter is marked{" "}
        <strong className="text-ink">High</strong>, <strong className="text-ink">Medium</strong> or{" "}
        <strong className="text-ink">Low</strong> importance, so you know what to study first.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <a href={PDF_PATH} download className={buttonClasses("primary", "lg")}>
          Download PDF
        </a>
        <a href={PDF_PATH} target="_blank" rel="noopener" className="text-sm font-semibold text-brand-700 hover:underline">
          Open in a new tab
        </a>
        <span className="text-sm text-muted">PDF, about 0.4 MB</span>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {SUBJECTS.map((s) => (
          <section key={s.name} className="rounded-card border border-line bg-surface p-5">
            <h2 className="font-semibold">{s.name}</h2>
            <p className="mt-1 text-sm text-muted">{s.text}</p>
          </section>
        ))}
      </div>

      <div className="mt-8 flex flex-col items-start gap-4 rounded-card border border-brand-200 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">Learn it, then test it</h2>
          <p className="mt-1 text-sm text-muted">Practise each topic straight after revising it, with timed tests and worked solutions.</p>
        </div>
        <ButtonLink href="/tests" size="lg" className="shrink-0">
          Practise now
        </ButtonLink>
      </div>
    </div>
  );
}
