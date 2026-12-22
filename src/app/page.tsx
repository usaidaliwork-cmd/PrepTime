import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import campus from "@/assets/campus.webp";
import { GraphPaper } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { QuickQuiz } from "@/features/quiz/QuickQuiz";
import { quizQuestions } from "@/features/quiz/questions";
import { books } from "@/lib/books";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  description:
    "Free NET mock tests for NUST Engineering: 200 MCQs in 180 minutes on a computer-based-test style screen, topic-wise Maths, Physics and English practice, and step-by-step solutions.",
  path: "/",
});

const steps = [
  { title: "Sign up free", body: "Email or Google. Takes a minute." },
  { title: "Practise 10 a day", body: "Today's practice picks your weakest topic. Keep your streak going." },
  { title: "Take full mocks", body: "Timed like the real NET. See your score, weak areas and solutions." },
];

const faqs = [
  { q: "Is it really free?", a: "Yes. Every test and solution is free until August 2027, and the books are free to download. You never enter a card." },
  { q: "Are these past papers?", a: "No. They are practice questions written in the style of the test, sorted by subject, topic and difficulty." },
  { q: "Does it work on a phone?", a: "Yes. Every page works on a phone, including the test screen. For full mocks a laptop is closer to test day." },
  { q: "What happens if my internet drops during a test?", a: "Your answers stay on your device and are sent when you are back online. The timer keeps running, as in the real test." },
];

export default function HomePage() {
  return (
    <>
      {/* ---------- Top section: headline, a question to answer straight away, buttons ---------- */}
      <section className="relative isolate overflow-hidden bg-brand-950 text-white">
        <Image src={campus} alt="" fill priority sizes="100vw" placeholder="blur" className="-z-20 object-cover object-[center_35%] opacity-20 mix-blend-luminosity" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/40 to-brand-950" />
        <GraphPaper />

        <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 pt-8 pb-14 sm:pt-16 sm:pb-20 lg:grid-cols-[1.15fr_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-0">
          <div className="lg:col-start-1 lg:row-start-1 lg:pt-6">
            <p className="mb-3 text-sm font-semibold text-brand-200">NUST Entry Test, Engineering</p>
            <h1 className="max-w-2xl text-4xl leading-[1.08] font-bold tracking-[-0.035em] sm:text-6xl">
              Practise for NET <span className="text-accent-400">the way you will take it.</span>
            </h1>
            <p className="mt-3 max-w-lg text-brand-100 sm:mt-5 sm:text-lg">
              Timed mocks, topic practice and clear feedback on every attempt, so you know exactly what to study next.
            </p>
          </div>

          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <QuickQuiz questions={quizQuestions} />
          </div>

          <div className="lg:col-start-1 lg:row-start-2 lg:mt-8">
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/try" size="lg" variant="accent">
                Try 10 NET questions
              </ButtonLink>
              <ButtonLink href="/signup" size="lg" variant="outlineInverse">
                Create a free account
              </ButtonLink>
            </div>
            <p className="mt-4 text-sm text-brand-100">
              <strong className="font-semibold text-white">Totally free until August 2027.</strong> No sign-up for the 10 questions.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Free books ---------- */}
      <section className="overflow-hidden border-b border-line bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:py-16 md:grid-cols-[1fr_auto] md:gap-14">
          <div>
            <h2 className="text-3xl leading-tight font-bold sm:text-4xl">7,000+ NET practice MCQs, with worked solutions</h2>
            <p className="mt-3 max-w-xl text-muted sm:text-lg">
              Two free PDF books. Chapter-wise Maths, Physics and English, a study guide with the key formulas, and a second book that explains every answer.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <ButtonLink href="/books" size="lg">
                Get the free books
              </ButtonLink>
              <span className="text-sm text-muted">No sign-up needed</span>
            </div>
          </div>
          <Link href="/books" aria-hidden tabIndex={-1} className="group flex justify-center px-4 py-2">
            {books.map((b, i) => (
              <Image
                key={b.file}
                src={b.cover}
                alt=""
                sizes="208px"
                className={`h-auto w-36 rounded-md shadow-2xl transition duration-300 motion-reduce:transform-none sm:w-52 ${
                  i === 0 ? "z-10 -rotate-6 group-hover:-translate-x-2 group-hover:-rotate-8" : "-ml-8 translate-y-4 rotate-6 group-hover:translate-x-2 group-hover:rotate-8"
                }`}
              />
            ))}
          </Link>
        </div>
      </section>

      {/* ---------- What you get: each point shown, not just described ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <h2 className="max-w-xl text-3xl leading-tight font-bold sm:text-4xl">Know the test before test day</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-6">
          <Feature className="md:col-span-4" title="Full-length timed mocks" body="200 MCQs in 180 minutes: Mathematics, Physics and English, on a screen laid out like the computer-based test.">
            <MiniExam />
          </Feature>
          <Feature className="md:col-span-2" title="Topic-wise practice" body="Pick a subject, topics, difficulty and length. Short sets for daily practice.">
            <ul className="flex flex-wrap gap-2 text-sm font-medium">
              {["Vectors", "Integral Calculus", "Optics", "Analogies", "Matrices", "Current Electricity", "Trigonometry", "Sequences & Series", "Kinematics", "Antonyms", "Conic Sections", "Heat & Thermodynamics"].map((t, i) => (
                <li key={t} className={`rounded-full border px-3 py-1 ${i === 1 || i === 5 ? "border-brand-700 bg-brand-700 text-white" : "border-field/60 text-ink"}`}>
                  {t}
                </li>
              ))}
            </ul>
          </Feature>
          <Feature className="md:col-span-3" title="Detailed feedback" body="Accuracy by section, topic and subtopic, time per question and a worked solution for every one.">
            <div className="space-y-3 text-sm">
              {[
                ["Kinematics", 85, "bg-brand-600"],
                ["Trigonometry", 65, "bg-accent-500"],
                ["Electrostatics", 40, "bg-danger"],
              ].map(([name, v, color]) => (
                <div key={name} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3">
                  <span className="font-medium">{name}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-line">
                    <span className={`block h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
                  </span>
                  <span className="text-right tabular-nums">{v}%</span>
                </div>
              ))}
            </div>
          </Feature>
          <Feature className="md:col-span-3" title="Progress over time" body="Every attempt is saved. Practise 10 questions a day and watch your streak and your weak topics move.">
            <div className="grid max-w-xs grid-cols-7 gap-1.5 text-center text-xs text-muted">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <div key={i} className="grid justify-items-center gap-1.5">
                  <span className={`grid size-9 place-items-center rounded-full ${i < 5 ? "bg-brand-600 text-white" : "border-2 border-dashed border-field"}`}>{i < 5 && <Icon name="check" className="size-4" />}</span>
                  {d}
                </div>
              ))}
            </div>
          </Feature>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
          <h2 className="text-3xl font-bold sm:text-4xl">How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-3 sm:gap-8">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4 sm:block">
                <span aria-hidden className="flex items-center gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-950 text-lg font-bold text-accent-400">{i + 1}</span>
                  {i < steps.length - 1 && <span className="hidden h-px flex-1 bg-field/60 sm:block" />}
                </span>
                <div className="sm:mt-4">
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                  <p className="mt-1 text-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Calculator and questions people ask ---------- */}
      <section className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <Link href="/aggregate-calculator" className="group relative isolate block overflow-hidden rounded-card bg-accent-400 p-6 text-brand-950 transition hover:bg-accent-500 sm:p-8">
          <Icon name="calculator" className="size-9" />
          <span className="mt-6 block text-2xl leading-tight font-bold tracking-tight">NUST aggregate calculator</span>
          <span className="mt-2 block">See your aggregate and the NET score you need for your target. Free, no sign-up.</span>
          <span className="mt-6 inline-flex items-center gap-2 font-semibold">
            Work it out <Icon name="arrow" className="size-5 transition group-hover:translate-x-1 motion-reduce:transform-none" />
          </span>
        </Link>
        <div>
          <h2 className="text-3xl font-bold">Common questions</h2>
          <div className="mt-4 divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold hover:text-brand-800 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Icon name="chevron" className="size-5 shrink-0 text-muted transition group-open:rotate-90 motion-reduce:transition-none" />
                </summary>
                <p className="max-w-prose pb-5 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="relative isolate overflow-hidden border-b border-white/10 bg-brand-950 text-white">
        <GraphPaper />
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 sm:py-16 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Start with a free mock test</h2>
            <p className="mt-2 text-brand-100">Sign up with email or Google in a minute.</p>
          </div>
          <ButtonLink href="/signup" size="lg" variant="accent" className="shrink-0">
            Sign up free
          </ButtonLink>
        </div>
      </section>
    </>
  );
}

function Feature({ title, body, className, children }: { title: string; body: string; className: string; children: ReactNode }) {
  return (
    <div className={`flex flex-col rounded-card border border-line bg-surface p-5 shadow-card sm:p-7 ${className}`}>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-lg text-muted">{body}</p>
      <div aria-hidden className="mt-6 flex flex-1 flex-col justify-end">
        {children}
      </div>
    </div>
  );
}

/** A small drawing of the exam screen, in its own colours. */
function MiniExam() {
  return (
    <div className="overflow-hidden rounded-control border-2 border-exam-border bg-exam-panel text-xs text-ink">
      <div className="flex items-center justify-between border-b-2 border-exam-border bg-white px-3 py-1.5 font-semibold">
        <span className="text-exam-green">Mathematics</span>
        <span className="rounded-sm bg-exam-timer px-2 py-0.5 text-white tabular-nums">172 min left</span>
      </div>
      <p className="bg-exam-bar px-3 py-1.5 font-semibold">Question No : 14 of 100</p>
      <p className="m-3 mb-2 border border-exam-border/50 bg-white p-2.5 font-mono">If f(x) = 3x + 2, find f(4).</p>
      <div className="mx-3 grid grid-cols-2 gap-1.5">
        {["10", "12", "14", "20"].map((o, i) => (
          <span key={o} className="flex items-center gap-2 border border-exam-border/50 bg-white px-2 py-1.5">
            <span className={`size-3 rounded-full border border-exam-border ${i === 2 ? "bg-exam-button ring-2 ring-white ring-inset" : ""}`} />
            {o}
          </span>
        ))}
      </div>
      <div className="mt-3 flex justify-end gap-1.5 bg-exam-bar px-3 py-2 text-white">
        {["Save", "Next", "Review"].map((b) => (
          <span key={b} className="rounded-sm bg-exam-button px-3 py-1 font-semibold">
            {b}
          </span>
        ))}
      </div>
    </div>
  );
}
