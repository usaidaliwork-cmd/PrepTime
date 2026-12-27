"use client";

import { Analytics } from "@vercel/analytics/next";

/** Vercel's visit counter, leaving out browsers driven by our own automated tests. */
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => (navigator.webdriver ? null : event)} />;
}
