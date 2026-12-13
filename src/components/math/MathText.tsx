"use client";

import "katex/dist/katex.min.css";
import { useEffect, useState } from "react";
import { splitMath } from "./splitMath";

/**
 * Shows text with $...$ maths rendered by KaTeX.
 *
 * KaTeX (about 75 KB) is downloaded only when a question actually contains
 * maths, and only on pages that use this component. Until it arrives the
 * raw text is shown. Ordinary text is rendered by React (always escaped);
 * only KaTeX's own output is inserted as HTML, and KaTeX escapes everything
 * it is given (trust: false), so question text cannot inject HTML.
 */

type Katex = typeof import("katex").default;
let katexPromise: Promise<Katex> | null = null;
function loadKatex(): Promise<Katex> {
  katexPromise ??= import("katex").then((m) => m.default);
  return katexPromise;
}

export function MathText({ text, latex }: { text: string; latex: boolean }) {
  const [katex, setKatex] = useState<Katex | null>(null);
  const needsMath = latex && text.includes("$");

  useEffect(() => {
    if (!needsMath || katex) return;
    let alive = true;
    loadKatex().then((k) => alive && setKatex(() => k)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [needsMath, katex]);

  if (!needsMath) return <>{text}</>;

  return (
    <>
      {splitMath(text).map((part, i) => {
        if (part.type === "text") return <span key={i}>{part.value}</span>;
        if (!katex) return <span key={i}>{part.raw}</span>;
        const html = katex.renderToString(part.value, {
          displayMode: part.display,
          throwOnError: false,
          trust: false,
          strict: "ignore",
          output: "html",
          maxSize: 20,
          maxExpand: 200,
        });
        return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </>
  );
}
