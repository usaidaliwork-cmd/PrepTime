import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import campus from "@/assets/campus.webp";
import { ButtonLink } from "@/components/ui/Button";
import { books } from "@/lib/books";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  description:
    "Free NET mock tests for NUST Engineering: 200 MCQs in 180 minutes on a computer-based-test style screen, topic-wise Maths, Physics and English practice, and step-by-step solutions.",
  path: "/",
});

const features: { title: string; body: string; icon: ReactNode; tint: string }[] = [
  {
    title: "Full-length timed mocks",
    body: "200 MCQs in 180 minutes: Mathematics, Physics and English, on a screen laid out like the computer-based test.",
    icon: <ClockIcon />,
    tint: "bg-brand-100 text-brand-800",
  },
  {
    title: "Topic-wise practice",
    body: "Pick a subject, topics, difficulty and length. Short sets for daily practice.",
    icon: <TargetIcon />,
    tint: "bg-sky-100 text-sky-800",
  },
  {
    title: "Detailed feedback",
    body: "Section, topic and subtopic accuracy, weak areas, time per question and full worked solutions.",
    icon: <ChartIcon />,
    tint: "bg-violet-100 text-violet-800",
  },
  {
    title: "Progress over time",
    body: "Every attempt is saved. See which topics are improving and practise the ones that are not.",
    icon: <TrendIcon />,
    tint: "bg-amber-100 text-amber-800",
  },
];

const steps = [
  { title: "Sign up free", body: "Email or Google. Takes a minute." },
  { title: "Practise 10 a day", body: "Today's practice picks your weakest topic. Keep your streak going." },
  { title: "Take full mocks", body: "Timed like the real NET. See your score, weak areas and solutions." },
];

export default function HomePage() {
  return (
    <>
      {/* ---------- Hero, with a faint campus photo behind it ---------- */}
      <section className="relative isolate overflow-hidden">
        <Image
          src={campus}
          alt=""
          fill
          priority
          sizes="100vw"
          placeholder="blur"
          className="-z-20 object-cover object-[center_35%] opacity-[0.22]"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-50/60 via-canvas/35 to-canvas" />
        <div aria-hidden className="absolute -top-24 -right-24 -z-10 size-72 rounded-full bg-brand-200/50 blur-3xl" />
        <div aria-hidden className="absolute top-40 -left-24 -z-10 size-64 rounded-full bg-accent-400/20 blur-3xl" />

        <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 pt-12 pb-14 sm:pt-20 sm:pb-20 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <p className="mb-3 text-sm font-semibold tracking-wide text-brand-700 uppercase">NUST Entry Test · Engineering</p>
            <h1 className="max-w-2xl text-3xl leading-tight font-bold sm:text-5xl">
              Practise for NET{" "}
              <span className="bg-gradient-to-r from-brand-700 to-brand-500 bg-clip-text text-transparent">the way you will take it.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted">
              Timed mocks, topic practice and clear feedback on every attempt, so you know exactly what to study next.
            </p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-accent-400 bg-accent-400/15 px-4 py-2 text-sm font-semibold text-ink">
              <span aria-hidden className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent-500 opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-2 rounded-full bg-accent-500" />
              </span>
              Totally free until August 2027
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/try" size="lg" className="shadow-lg shadow-brand-700/20">
                Try 10 NET questions
              </ButtonLink>
              <ButtonLink href="/signup" size="lg" variant="secondary">
                Create a free account
              </ButtonLink>
            </div>
            <p className="mt-3 text-sm text-muted">Exam-style screen, no sign-up. Score and solutions at the end.</p>
          </div>

          <HeroPreview />
        </div>
      </section>

      {/* ---------- Free books ---------- */}
      <section className="mx-auto max-w-5xl px-4 pt-4 pb-8 sm:pt-8">
        <div className="grid items-center gap-8 overflow-hidden rounded-card border border-brand-200 bg-gradient-to-br from-brand-50 to-surface p-6 shadow-card sm:p-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-sm font-semibold tracking-wide text-brand-700 uppercase">New · Free PDF books</p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">7,000+ NET practice MCQs, with worked solutions</h2>
            <p className="mt-3 max-w-xl text-muted">
              Chapter-wise Maths, Physics and English, a study guide with the key formulas, and a second book that explains every answer.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <ButtonLink href="/books" size="lg">
                Get the free books
              </ButtonLink>
              <span className="text-sm text-muted">No sign-up needed</span>
            </div>
          </div>
          <Link href="/books" aria-hidden tabIndex={-1} className="flex justify-center gap-4 px-2 py-2">
            {books.map((b, i) => (
              <Image
                key={b.file}
                src={b.cover}
                alt=""
                sizes="160px"
                className={`h-auto w-32 rounded-md shadow-xl sm:w-40 ${i === 0 ? "-rotate-3" : "rotate-3"}`}
              />
            ))}
          </Link>
        </div>
      </section>

      {/* ---------- What you get ---------- */}
      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-bold">What you get</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-card border border-line bg-surface p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg motion-reduce:transform-none"
            >
              <span aria-hidden className={`grid size-11 place-items-center rounded-xl ${f.tint}`}>
                {f.icon}
              </span>
              <h3 className="mt-4 font-semibold text-ink">{f.title}</h3>
              <p className="mt-2 text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Aggregate calculator ---------- */}
      <section className="mx-auto max-w-5xl px-4 pb-12">
        <Link
          href="/aggregate-calculator"
          className="group flex items-center gap-4 rounded-card border border-accent-400 bg-accent-400/10 p-5 shadow-card transition hover:bg-accent-400/20"
        >
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent-400 text-ink">
            <CalculatorIcon />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold text-ink">NUST aggregate calculator</span>
            <span className="block text-sm text-muted">See your aggregate and the NET score you need for your target. Free, no sign-up.</span>
          </span>
          <span aria-hidden className="ml-auto text-xl text-ink transition group-hover:translate-x-1 motion-reduce:transform-none">
            →
          </span>
        </Link>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="mx-auto max-w-5xl px-4 pb-12">
        <h2 className="mb-6 text-2xl font-bold">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-card border border-line bg-surface p-5 shadow-card">
              <span aria-hidden className="grid size-9 place-items-center rounded-full bg-brand-700 font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="mx-auto max-w-5xl px-4 pb-16">
        <div className="relative isolate flex flex-col items-start gap-4 overflow-hidden rounded-card bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div aria-hidden className="absolute -top-16 -right-10 -z-10 size-48 rounded-full bg-white/10" />
          <div aria-hidden className="absolute -bottom-20 left-1/3 -z-10 size-40 rounded-full bg-accent-400/20" />
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">Start with a free mock test</h2>
            <p className="mt-1 text-brand-100">Totally free until August 2027. Sign up with email or Google in a minute.</p>
          </div>
          <ButtonLink href="/signup" size="lg" variant="inverse" className="shrink-0">
            Sign up free
          </ButtonLink>
        </div>
      </section>
    </>
  );
}

/** A small, decorative preview of the dashboard (desktop only). */
function HeroPreview() {
  return (
    <div aria-hidden className="relative hidden h-80 lg:block">
      <div className="absolute top-0 right-0 w-64 rotate-2 rounded-card border border-line bg-surface/95 p-4 shadow-xl">
        <p className="text-xs font-semibold text-muted">Full mock · result</p>
        <p className="mt-1 text-3xl font-bold text-brand-700">82%</p>
        <div className="mt-3 space-y-2 text-xs">
          {[
            ["Mathematics", 78],
            ["Physics", 85],
            ["English", 90],
          ].map(([name, v]) => (
            <div key={name}>
              <div className="flex justify-between">
                <span>{name}</span>
                <span className="font-semibold">{v}%</span>
              </div>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line">
                <span className="block h-full rounded-full bg-brand-600" style={{ width: `${v}%` }} />
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute bottom-6 left-0 w-56 -rotate-2 rounded-card border border-line bg-surface/95 p-4 shadow-xl">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" className="size-7 text-accent-500" fill="currentColor">
            <path d="M12 2c.6 3.2-1 5.1-2.6 6.9C7.9 10.6 6.5 12.2 6.5 15a5.5 5.5 0 0 0 11 0c0-2-.8-3.6-1.8-4.9-.3 1.3-1 2.3-2 2.8.4-3.9-.6-8.2-1.7-10.9Z" />
          </svg>
          <p>
            <span className="text-2xl font-bold">7</span> <span className="text-sm font-semibold">day streak</span>
          </p>
        </div>
        <div className="mt-3 flex gap-1.5">
          {[1, 1, 1, 0.5, 1, 1, 1].map((v, i) => (
            <span key={i} className={`size-5 rounded-full ${v === 1 ? "bg-brand-600" : "border-2 border-dashed border-accent-500"}`} />
          ))}
        </div>
      </div>
      <div className="absolute right-10 bottom-0 rounded-full border border-line bg-surface/95 px-4 py-2 text-sm font-semibold shadow-lg">
        <span className="text-brand-700">30</span> days to NET
      </div>
    </div>
  );
}

// ---------- icons ----------

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function TargetIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  );
}

function CalculatorIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" />
    </svg>
  );
}

function TrendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 17 6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </svg>
  );
}
