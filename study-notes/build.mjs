// Builds the study-notes PDF: notes.txt -> notes.html (KaTeX rendered here) -> PDF via Chrome.
// Run from the repo root: node study-notes/build.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import katex from "katex";

const dir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const src = fs.readFileSync(path.join(dir, "notes.txt"), "utf8").replace(/\r/g, "");
const out = path.join(dir, "Preptime-Formula-and-Topic-Guide.pdf");
const html = path.join(dir, "notes.html");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rich = (s) =>
  s
    .split(/(\$[^$]+\$)/)
    .map((p) =>
      p.startsWith("$") && p.endsWith("$") && p.length > 1
        ? katex.renderToString(p.slice(1, -1), { throwOnError: true, strict: "ignore" })
        : esc(p),
    )
    .join("");

const LEVEL = {
  high: ["High", "Study first and in depth"],
  medium: ["Medium", "Regular practice"],
  low: ["Low", "Quick revision"],
};

const subjects = [];
for (const raw of src.split("\n")) {
  const line = raw.trim();
  if (!line) continue;
  if (line.startsWith("## ")) {
    const [name, lvl] = line.slice(3).split(" | ");
    if (!LEVEL[lvl]) throw new Error("bad level: " + line);
    subjects.at(-1).topics.push({ name, lvl, focus: "", items: [], tips: [] });
  } else if (line.startsWith("# ")) {
    const [name, color] = line.slice(2).split(" | ");
    subjects.push({ name, color, intro: "", topics: [] });
  } else {
    const s = subjects.at(-1), t = s.topics.at(-1);
    const body = line.slice(2);
    if (line.startsWith("> ")) t ? (t.focus = body) : (s.intro = body);
    else if (line.startsWith("- ")) t.items.push(body);
    else if (line.startsWith("! ")) t.tips.push(body);
    else throw new Error("unknown line: " + line);
  }
}

const pill = (lvl) => `<span class="pill ${lvl}">${LEVEL[lvl][0]}</span>`;
const summary = (s) =>
  ["high", "medium", "low"]
    .map((l) => {
      const ts = s.topics.filter((t) => t.lvl === l);
      return ts.length ? `<tr><td>${pill(l)}</td><td>${ts.map((t) => esc(t.name)).join(" · ")}</td></tr>` : "";
    })
    .join("");

const body = subjects
  .map(
    (s) => `
<section class="subject" style="--c:${s.color}">
  <h1>${esc(s.name)}</h1>
  <p class="intro">${rich(s.intro)}</p>
  <table class="summary">${summary(s)}</table>
  ${s.topics
    .map(
      (t) => `
  <article class="topic ${t.lvl}">
    <h2>${esc(t.name)} ${pill(t.lvl)}</h2>
    ${t.focus ? `<p class="focus">${rich(t.focus)}</p>` : ""}
    <ul>${t.items.map((i) => `<li>${rich(i)}</li>`).join("")}</ul>
    ${t.tips.map((x) => `<p class="tip"><b>Tip.</b> ${rich(x)}</p>`).join("")}
  </article>`,
    )
    .join("")}
</section>`,
  )
  .join("");

// Inline KaTeX's CSS with its woff2 fonts as data URIs, so the HTML is self-contained.
const katexDir = path.resolve("node_modules/katex/dist");
const katexCss = fs
  .readFileSync(path.join(katexDir, "katex.min.css"), "utf8")
  .replace(/url\((fonts\/[^)]+?\.woff2)\)\s*format\("woff2"\)(,url\([^)]+\)\s*format\("[^"]+"\))*/g, (_, f) =>
    `url(data:font/woff2;base64,${fs.readFileSync(path.join(katexDir, f)).toString("base64")}) format("woff2")`,
  );
fs.writeFileSync(
  html,
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>Preptime Formula &amp; Topic Guide</title>
<style>${katexCss}</style>
<style>
@page { size: A4; margin: 14mm 14mm 16mm; }
* { box-sizing: border-box; }
body { font: 10pt/1.45 "Segoe UI", Arial, sans-serif; color: #1f2937; margin: 0; }
.katex { font-size: 1.05em; }
.cover { height: 265mm; display: flex; flex-direction: column; justify-content: center; padding: 0 8mm; }
.cover .brand { font-size: 13pt; letter-spacing: .2em; text-transform: uppercase; color: #6b7280; }
.cover h1 { font-size: 30pt; line-height: 1.15; margin: 6mm 0 4mm; color: #111827; }
.cover p { font-size: 11pt; max-width: 150mm; }
.key { margin-top: 10mm; border-collapse: collapse; }
.key td { padding: 2.5mm 4mm 2.5mm 0; vertical-align: middle; font-size: 10.5pt; }
.howto { margin-top: 8mm; font-size: 10pt; }
.howto li { margin: 1.5mm 0; }
.note { margin-top: auto; font-size: 8.5pt; color: #6b7280; }
.subject { break-before: page; }
.subject > h1 { font-size: 22pt; margin: 0 0 2mm; color: var(--c); border-bottom: 3px solid var(--c); padding-bottom: 2mm; }
.intro { margin: 0 0 4mm; color: #374151; }
.summary { width: 100%; border-collapse: collapse; margin-bottom: 6mm; font-size: 9.5pt; }
.summary td { padding: 1.5mm 2mm; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
.summary td:first-child { width: 22mm; }
.topic { break-inside: avoid; border: 1px solid #e5e7eb; border-left: 4px solid var(--c); border-radius: 2mm; padding: 3mm 4mm; margin: 0 0 4mm; }
.topic h2 { font-size: 12.5pt; margin: 0 0 1.5mm; display: flex; align-items: center; gap: 3mm; color: #111827; }
.focus { margin: 0 0 1.5mm; color: #4b5563; font-style: italic; }
.topic ul { margin: 0; padding-left: 5mm; }
.topic li { margin: 1mm 0; }
.tip { margin: 2mm 0 0; background: #f9fafb; border-radius: 1.5mm; padding: 1.5mm 3mm; font-size: 9.5pt; }
.pill { display: inline-block; font-size: 7.5pt; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; border-radius: 99px; padding: .6mm 2.6mm; }
.pill.high { background: #fee2e2; color: #991b1b; }
.pill.medium { background: #fef3c7; color: #92400e; }
.pill.low { background: #e5e7eb; color: #374151; }
</style></head><body>
<section class="cover">
  <div class="brand">Preptime</div>
  <h1>Formula &amp; Topic Guide<br>Mathematics · Physics · English</h1>
  <p>The key formulas, rules and habits for engineering entry-test preparation, topic by topic, with a guide to how much attention each topic deserves.</p>
  <table class="key">
    <tr><td>${pill("high")}</td><td>Comes up often. Study first and in depth.</td></tr>
    <tr><td>${pill("medium")}</td><td>Comes up regularly. Practise until it is quick.</td></tr>
    <tr><td>${pill("low")}</td><td>Comes up less often. Revise the key points.</td></tr>
  </table>
  <ul class="howto">
    <li>Learn a topic's formulas, then practise questions on it straight away.</li>
    <li>Work without a calculator: the numbers in the test are chosen to be done by hand.</li>
    <li>Know the standard values (angles, constants, unit conversions) by heart; they save the most time.</li>
    <li>Do not leave a question blank: make your best choice and move on, then come back if time allows.</li>
  </ul>
  <p class="note">Prepared by Preptime for practice and revision. Preptime is an independent practice website and is not affiliated with any university or testing body.</p>
</section>
${body}
</body></html>`,
);

const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => fs.existsSync(p));
execFileSync(chrome, [
  "--headless=new",
  "--disable-gpu",
  "--no-pdf-header-footer",
  "--allow-file-access-from-files",
  `--print-to-pdf=${out}`,
  pathToFileURL(html).href,
], { stdio: "ignore" });
console.log("wrote", out, fs.statSync(out).size, "bytes");

// The site serves this copy at /downloads/preptime-formula-guide.pdf (the /study-guide page).
const site = path.resolve("public/downloads/preptime-formula-guide.pdf");
fs.mkdirSync(path.dirname(site), { recursive: true });
fs.copyFileSync(out, site);
console.log("copied to", site);
