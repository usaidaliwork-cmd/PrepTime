import type { ReactNode } from "react";

/** Graph paper with two curves, as on the book covers. Sits behind the content of a dark band. */
export function GraphPaper({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.055)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.055)_1px,transparent_1px)] bg-[size:32px_32px]" />
      <svg viewBox="0 0 800 320" preserveAspectRatio="xMaxYMid slice" className="absolute inset-y-0 right-0 h-full w-full max-w-4xl [mask-image:linear-gradient(to_right,transparent_35%,black_80%)] opacity-40 sm:opacity-100" fill="none" strokeLinecap="round">
        <path d="M160 240C240 240 250 90 330 90s90 150 170 150S590 90 670 90s90 150 170 150" stroke="var(--color-accent-400)" strokeWidth="2" opacity="0.5" />
        <path d="M420-20C470 330 700 330 750-20" stroke="var(--color-brand-400)" strokeWidth="2" opacity="0.4" />
      </svg>
    </div>
  );
}

/** The dark band at the top of a page: its name, one line about it, and room for a control on the right. */
export function PageHeader({
  title,
  eyebrow,
  children,
  aside,
  width = "max-w-6xl",
  overlap = false,
}: {
  title: ReactNode;
  eyebrow?: string;
  children?: ReactNode;
  aside?: ReactNode;
  /** the same max width as the page below it */
  width?: string;
  /** leaves room for cards that slide up over the band */
  overlap?: boolean;
}) {
  return (
    <div className="relative isolate overflow-hidden bg-brand-950 text-white">
      <GraphPaper />
      <div className={`mx-auto flex flex-wrap items-end justify-between gap-4 px-4 pt-8 sm:pt-10 ${overlap ? "pb-20" : "pb-8 sm:pb-10"} ${width}`}>
        <div className="min-w-0">
          {eyebrow && <p className="mb-1.5 text-sm font-semibold text-accent-400">{eyebrow}</p>}
          <h1 className="text-3xl leading-tight font-bold sm:text-4xl">{title}</h1>
          {children && <div className="mt-2 max-w-2xl text-brand-100">{children}</div>}
        </div>
        {aside}
      </div>
    </div>
  );
}
