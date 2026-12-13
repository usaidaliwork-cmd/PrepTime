import katex from "katex";
import { describe, expect, it } from "vitest";
import { splitMath } from "./splitMath";

describe("splitMath", () => {
  it("separates text and maths", () => {
    expect(splitMath("Find $x^2$ when $$y=1$$.")).toEqual([
      { type: "text", value: "Find " },
      { type: "math", value: "x^2", raw: "$x^2$", display: false },
      { type: "text", value: " when " },
      { type: "math", value: "y=1", raw: "$$y=1$$", display: true },
      { type: "text", value: "." },
    ]);
  });

  it("leaves text without maths (or with a lone $) alone", () => {
    expect(splitMath("Costs $5 only")).toEqual([{ type: "text", value: "Costs $5 only" }]);
  });

  it("KaTeX escapes HTML inside maths (no script injection)", () => {
    const html = katex.renderToString("\\text{<img src=x onerror=alert(1)>}", { throwOnError: false, trust: false });
    expect(html).not.toContain("<img");
    const link = katex.renderToString("\\href{javascript:alert(1)}{x}", { throwOnError: false, trust: false });
    expect(link).not.toMatch(/<a\b|href=/); // refused: shown as plain red text, never a link
  });
});
