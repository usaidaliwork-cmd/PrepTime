import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { TextPage } from "@/components/layout/TextPage";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = pageMetadata({ title: "Terms", description: "The terms of use for Preptime, an independent NET practice site.", path: "/terms" });

export default function TermsPage() {
  return (
    <TextPage title="Terms of use" updated="13 December 2026">
      <p>By using {siteConfig.name} you agree to these terms.</p>
      <h2>Practice only</h2>
      <p>
        The site is for practice. Questions, timings and scores are our own and are not official NUST material. A good score here does
        not guarantee a result in the real test.
      </p>
      <h2>Your account</h2>
      <ul>
        <li>Keep your password private. One account per person.</li>
        <li>Do not try to break, overload or get around the site&apos;s protections, or copy the question bank.</li>
        <li>We may suspend accounts that misuse the site.</li>
      </ul>
      <h2>Content</h2>
      <p>
        The questions and solutions on this site belong to {siteConfig.name}. You may use them for your own study, but not copy,
        republish or sell them.
      </p>
      <h2>Changes</h2>
      <p>We may update the site and these terms. Important changes will be shown on the site.</p>
    </TextPage>
  );
}
