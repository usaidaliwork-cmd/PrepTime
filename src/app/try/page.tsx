import { pageMetadata } from "@/lib/seo";
import { SampleTest } from "@/features/sample/SampleTest";
import { sampleQuestions } from "@/features/sample/questions";

export const metadata = pageMetadata({
  title: "Try 10 Free NET MCQs with Solutions",
  description:
    "Try 10 NUST Entry Test practice MCQs in Maths, Physics and English. See your score and step-by-step solutions straight away. Free, no sign-up.",
  path: "/try",
});

export default function TryPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">Try 10 NET questions</h1>
      <p className="mt-1 mb-5 text-muted">Maths, Physics and English, on a screen laid out like the computer-based test. No sign-up.</p>
      <SampleTest questions={sampleQuestions} />
    </div>
  );
}
