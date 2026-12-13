"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";

/**
 * Shown when a page fails unexpectedly. Never shows technical details
 * (they stay in the server log); offers to try again.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    Sentry.captureException(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-muted">
        This page could not be loaded. Your answers in a running test are saved on your device and will be sent when the page works again.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="h-10 rounded-control bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800">
          Try again
        </button>
        <Link href="/dashboard" className="inline-flex h-10 items-center rounded-control border border-line bg-surface px-4 text-sm font-semibold hover:bg-canvas">
          Go to the dashboard
        </Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-subtle">Error reference: {error.digest}</p>}
    </div>
  );
}
