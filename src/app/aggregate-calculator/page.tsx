import { pageMetadata } from "@/lib/seo";
import { ButtonLink } from "@/components/ui/Button";
import { AggregateCalculator } from "@/features/aggregate/AggregateCalculator";

export const metadata = pageMetadata({
  title: "NUST Aggregate Calculator 2027",
  description:
    "Calculate your NUST aggregate (NET 75%, FSc 15%, Matric 10%) and the NET score you need for your target. Free, instant, no sign-up.",
  path: "/aggregate-calculator",
  image: "/aggregate-calculator/opengraph-image",
});

export default function AggregateCalculatorPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <p className="mb-2 text-sm font-semibold tracking-wide text-brand-700 uppercase">Free tool</p>
      <h1 className="text-3xl font-bold">NUST aggregate calculator</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Your aggregate is <strong className="text-ink">NET 75%</strong> + <strong className="text-ink">FSc 15%</strong> +{" "}
        <strong className="text-ink">Matric 10%</strong>. Enter your marks to see your aggregate, or the NET score you need for your
        target.
      </p>

      <div className="mt-6">
        <AggregateCalculator />
      </div>

      <div className="mt-8 flex flex-col items-start gap-4 rounded-card border border-brand-200 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">NET is 75% of your aggregate</h2>
          <p className="mt-1 text-sm text-muted">Every extra NET mark counts the most. Practise with timed mocks, totally free until August 2027.</p>
        </div>
        <ButtonLink href="/signup" size="lg" className="shrink-0">
          Practise free
        </ButtonLink>
      </div>

      <p className="mt-6 text-xs text-muted">
        Weights as publicly reported for NUST&apos;s NET-based undergraduate admissions. Always check the latest rules on NUST&apos;s
        official website. Closing merit differs by programme, campus and year. Your marks stay on your device; nothing is sent or saved.
      </p>
    </div>
  );
}
