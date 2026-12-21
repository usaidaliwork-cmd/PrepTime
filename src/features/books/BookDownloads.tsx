"use client";

import Image from "next/image";
import { useState } from "react";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { books } from "@/lib/books";

/** The two books, and once one is downloading, a next step so the visit does not end there. */
export function BookDownloads() {
  const [started, setStarted] = useState<string | null>(null);
  return (
    <>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {books.map((b) => (
          <section key={b.file} className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5 shadow-card sm:flex-row">
            <Image src={b.cover} alt={`Cover of ${b.title}`} sizes="176px" priority className="h-auto w-36 shrink-0 self-start rounded-md shadow-lg sm:w-44" />
            <div className="flex min-w-0 flex-col items-start">
              <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">{b.kind}</p>
              <h2 className="mt-1 text-lg leading-snug font-bold">{b.title}</h2>
              <p className="mt-2 text-sm text-muted">{b.text}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
                {b.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <div className="mt-auto pt-5">
                <a href={b.file} download onClick={() => setStarted(b.kind)} aria-label={`Download ${b.title} (PDF)`} className={buttonClasses("primary", "lg")}>
                  Download PDF
                </a>
                <p className="mt-2 text-sm text-muted">
                  {b.pages} pages, {b.size} ·{" "}
                  <a href={b.file} target="_blank" rel="noopener" aria-label={`Open ${b.title} in a new tab`} className="font-semibold text-brand-700 hover:underline">
                    Open
                  </a>
                </p>
              </div>
            </div>
          </section>
        ))}
      </div>

      <div aria-live="polite">
        {started && (
          <div className="mt-6 flex flex-col items-start gap-4 rounded-card border-2 border-accent-400 bg-accent-400/10 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-bold">📥 Your {started.toLowerCase()} is downloading.</p>
              <p className="mt-1 text-sm text-muted">While it downloads, see how you do on 10 questions on the real test screen. Takes 9 minutes, no sign-up.</p>
            </div>
            <ButtonLink href="/try" size="lg" className="shrink-0">
              Try 10 questions
            </ButtonLink>
          </div>
        )}
      </div>
    </>
  );
}
