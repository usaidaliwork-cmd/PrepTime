import { pageMetadata } from "@/lib/seo";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";

/** The PDF lives in public/downloads; study-notes/build.mjs rebuilds and copies it there. */
const PDF_PATH = "/downloads/preptime-formula-guide.pdf";

export const metadata = pageMetadata({
  title: "NET Maths & Physics Formulas: Free PDF Guide",
  description:
    "Free printable formula sheet for NET Engineering prep: key Maths and Physics formulas, English rules and tips, with every topic rated by importance.",
  path: "/study-guide",
  image: "/study-guide/opengraph-image",
});

const SUBJECTS = [
  {
    name: "Mathematics",
    text: "Trigonometry, conic sections, calculus, functions, sequences, lines, complex numbers, matrices, vectors, probability, binomial theorem and more.",
  },
  {
    name: "Physics",
    text: "Waves, modern physics, current electricity, magnetism, electrostatics, optics, mechanics, heat, electronics, AC and fluids, with units.",
  },
  {
    name: "English",
    text: "Vocabulary, antonyms, analogies, spelling, reading comprehension and grammar: techniques, word roots and common traps.",
  },
];

export default function StudyGuidePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <p className="mb-2 text-sm font-semibold tracking-wide text-brand-700 uppercase">Free download</p>
      <h1 className="text-3xl font-bold">Formula &amp; topic guide</h1>
      <p className="mt-2 max-w-2xl text-muted">
        The key formulas, rules and tips for Mathematics, Physics and English on 14 printable A4 pages. Every topic is marked{" "}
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
        <span className="text-sm text-muted">PDF, about 0.5 MB</span>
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
