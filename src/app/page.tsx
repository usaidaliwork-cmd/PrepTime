import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const features = [
  {
    title: "Full-length timed mocks",
    body: "200 MCQs in 180 minutes: Mathematics, Physics and English, on a screen laid out like the computer-based test.",
  },
  {
    title: "Topic-wise practice",
    body: "Pick a subject, topics, difficulty and length. Short sets for daily practice.",
  },
  {
    title: "Detailed feedback",
    body: "Section, topic and subtopic accuracy, weak areas, time per question and full worked solutions.",
  },
  {
    title: "Progress over time",
    body: "Every attempt is saved. See which topics are improving and practise the ones that are not.",
  },
];

const stats = [
  { value: "6,000", label: "practice questions" },
  { value: "35", label: "topics covered" },
  { value: "180 min", label: "full mock timer" },
];

export default function HomePage() {
  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-canvas">
        <div className="mx-auto max-w-5xl px-4 pt-12 pb-10 sm:pt-20 sm:pb-16">
          <p className="mb-3 text-sm font-semibold tracking-wide text-brand-700 uppercase">
            NUST Entry Test · Engineering
          </p>
          <h1 className="max-w-2xl text-3xl leading-tight font-bold sm:text-5xl">
            Practise for NET the way you will take it.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Timed mocks, topic practice and clear feedback on every attempt, so you know exactly what
            to study next.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/signup" size="lg">
              Create a free account
            </ButtonLink>
            <ButtonLink href="/login" size="lg" variant="secondary">
              I already have an account
            </ButtonLink>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-2xl font-bold text-ink">{s.value}</dd>
                <dd className="text-sm text-muted">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-bold">What you get</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {features.map((f) => (
            <Card key={f.title}>
              <h3 className="font-semibold text-ink">{f.title}</h3>
              <p className="mt-2 text-muted">{f.body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-16">
        <Card
          tone="brand"
          className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold">Start with a free mock test</h2>
            <p className="mt-1 text-brand-100">Sign up with email or Google. It takes a minute.</p>
          </div>
          <ButtonLink href="/signup" size="lg" variant="inverse">
            Sign up free
          </ButtonLink>
        </Card>
      </section>
    </>
  );
}
