import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { TextPage } from "@/components/layout/TextPage";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description: "Preptime is an independent, free practice site for the NUST Entry Test (NET) Engineering: timed mocks, topic practice and worked solutions.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <TextPage title={`About ${siteConfig.name}`}>
      <p>
        {siteConfig.name} helps students prepare for the NUST Entry Test (NET) for Engineering. You can take timed full-length mocks
        laid out like the computer-based test, subject tests and topic practice, then see exactly which topics need more work.
      </p>
      <h2>What you get</h2>
      <ul>
        <li>Full mocks with 200 questions in 180 minutes: Mathematics, Physics and English.</li>
        <li>A result for every test, broken down by topic and subtopic, with the time you spent.</li>
        <li>Review of every question with the correct answer and a worked solution.</li>
        <li>Topic progress over time, and one-click practice for your weak topics.</li>
      </ul>
      <h2>Independent</h2>
      <p>
        This is an independent practice site. It is not run by, endorsed by or connected to NUST. The test format follows publicly
        available information and may differ from the real test.
      </p>
    </TextPage>
  );
}
