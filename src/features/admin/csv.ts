/**
 * A small CSV reader for the bulk import (RFC 4180: commas, "quoted" fields,
 * "" for a quote inside quotes, line breaks inside quotes). No library needed.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, ""); // Excel adds a byte-order mark
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

const OPTION_COLUMNS = [
  ["option_a", "a", "option1", "option_1"],
  ["option_b", "b", "option2", "option_2"],
  ["option_c", "c", "option3", "option_3"],
  ["option_d", "d", "option4", "option_4"],
];

export type CsvResult = { items: Record<string, unknown>[]; error?: string };

/**
 * Turn CSV rows into questions in the bank's JSON format (PROJECT.md section 3).
 * Columns (any order, header names not case-sensitive):
 *   id, topic, subtopic, difficulty, style, question, option_a..option_d, answer, solution
 */
export function csvToQuestions(text: string): CsvResult {
  const rows = parseCsv(text);
  if (rows.length < 2) return { items: [], error: "The CSV file needs a header row and at least one question." };
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const col = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const idx = {
    id: col("id", "external_id"),
    topic: col("topic"),
    subtopic: col("subtopic"),
    difficulty: col("difficulty"),
    style: col("style"),
    question: col("question", "question_text"),
    answer: col("answer"),
    solution: col("solution"),
    options: OPTION_COLUMNS.map((names) => col(...names)),
  };
  const missing = (["id", "topic", "difficulty", "question", "answer"] as const).filter((k) => idx[k] < 0);
  if (idx.options.some((i) => i < 0)) missing.push("option_a…option_d" as never);
  if (missing.length) return { items: [], error: `Missing column(s): ${missing.join(", ")}.` };

  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
  const items = rows.slice(1).map((r) => {
    const item: Record<string, unknown> = {
      id: get(r, idx.id),
      topic: get(r, idx.topic),
      subtopic: get(r, idx.subtopic),
      difficulty: get(r, idx.difficulty).toLowerCase(),
      question: get(r, idx.question),
      options: idx.options.map((i) => get(r, i)),
      answer: get(r, idx.answer).toUpperCase(),
      solution: get(r, idx.solution),
    };
    const style = get(r, idx.style);
    if (style) item.style = style;
    return item;
  });
  return { items };
}
