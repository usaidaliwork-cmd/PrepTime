/** Split text into plain parts and $inline$ / $$display$$ maths parts. */

export type MathPart =
  | { type: "text"; value: string }
  | { type: "math"; value: string; raw: string; display: boolean };

const PATTERN = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;

export function splitMath(text: string): MathPart[] {
  const parts: MathPart[] = [];
  let last = 0;
  for (const m of text.matchAll(PATTERN)) {
    const start = m.index ?? 0;
    if (start > last) parts.push({ type: "text", value: text.slice(last, start) });
    const display = m[1] !== undefined;
    parts.push({ type: "math", value: (display ? m[1] : m[2]).trim(), raw: m[0], display });
    last = start + m[0].length;
  }
  if (last < text.length) parts.push({ type: "text", value: text.slice(last) });
  return parts;
}
