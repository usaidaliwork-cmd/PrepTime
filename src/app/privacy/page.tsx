import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { TextPage } from "@/components/layout/TextPage";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = pageMetadata({ title: "Privacy", description: "How Preptime collects, uses and protects your data.", path: "/privacy" });

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy" updated="27 December 2026">
      <p>This page explains what {siteConfig.name} stores about you and why. In short: only what the site needs to work.</p>
      <h2>What we store</h2>
      <ul>
        <li>Your email address and name, to create your account and send sign-in emails.</li>
        <li>Your password, stored only in scrambled (hashed) form by our login provider. We cannot read it.</li>
        <li>Your tests: the questions you were given, your answers, time spent and results, so we can show your progress.</li>
        <li>If you sign in with Google: your Google email and name.</li>
      </ul>
      <h2>How it is used</h2>
      <ul>
        <li>To run your account, your tests and your results.</li>
        <li>
          In anonymous totals to improve the site (for example, finding questions that most students get wrong). The only ranking
          shown to other students is a percentage, never your name.
        </li>
        <li>We do not sell your data and we do not show advertising.</li>
      </ul>
      <h2>Where it is kept</h2>
      <p>
        Data is stored with Supabase, our database and login provider, in its Mumbai (India) region. The website is hosted by our hosting
        provider. These providers process data for us only.
      </p>
      <h2>Visit statistics</h2>
      <p>
        We count visits with Vercel Web Analytics, our hosting provider&apos;s privacy-friendly tool: which pages are viewed, the
        referring website, and the device and country. It uses no cookies and does not identify you or follow you across other sites.
      </p>
      <p>We also count how many times each free book is downloaded per day. That is only a number: nothing about you is stored with it.</p>
      <h2>Cookies</h2>
      <p>We use only the cookies needed to keep you logged in. There are no tracking or advertising cookies.</p>
      <h2>Your choices</h2>
      <ul>
        <li>
          You can change your name and password, or delete your account, in{" "}
          <Link href="/settings" className="text-brand-700 underline">
            Settings
          </Link>
          . Deleting your account removes your profile, tests, answers and results straight away.
        </li>
        <li>Questions about your data: contact us using the details on this site.</li>
      </ul>
    </TextPage>
  );
}
