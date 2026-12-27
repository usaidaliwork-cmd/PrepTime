"use client";

import Image from "next/image";
import { useState } from "react";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { books } from "@/lib/books";
import { countBookDownloadAction } from "./actions";

/** Counts the click; the download itself does not wait for it. Our automated tests are left out. */
function count(id: string) {
  if (!navigator.webdriver) void countBookDownloadAction(id).catch(() => {});
}

/** The two books, and once one is downloading, a next step so the visit does not end there. */
export function BookDownloads() {
  const [started, setStarted] = useState<string | null>(null);
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        {books.map((b) => (
          <section key={b.file} className="flex flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card sm:flex-row">
            <div className="grid shrink-0 place-items-center bg-brand-50 px-6 py-7">
              <Image src={b.cover} alt={`Cover of ${b.title}`} sizes="192px" priority className="h-auto w-44 rounded-md shadow-xl sm:w-48" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-start p-5 sm:p-6">
              <p className="text-sm font-semibold text-brand-700">{b.kind}</p>
              <h2 className="mt-1 text-xl leading-snug font-bold">{b.title}</h2>
              <p className="mt-2 text-sm text-muted">{b.text}</p>
              <ul className="mt-4 space-y-2 text-sm">
                {b.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <Icon name="check" className="size-5 shrink-0 text-brand-600" />
                    {p}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-5">
                <a href={b.file} download onClick={() => {
                    setStarted(b.kind);
                    count(b.id);
                  }} aria-label={`Download ${b.title} (PDF)`} className={buttonClasses("primary", "lg")}>
                  Download PDF
                </a>
                <p className="mt-2 text-sm text-muted">
                  {b.pages} pages, {b.size} ·{" "}
                  <a href={b.file} target="_blank" rel="noopener" onClick={() => count(b.id)} aria-label={`Open ${b.title} in a new tab`} className="font-semibold text-brand-700 hover:underline">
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
