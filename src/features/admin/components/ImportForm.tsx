"use client";

import { useState, useTransition } from "react";
import { importChunkAction, type ImportChunkResult } from "../actions";
import { csvToQuestions } from "../csv";
import type { Problem } from "../import/questions";
import type { Subject } from "../queries";
import { inputClass } from "./bits";

const CHUNK = 500;

type Report = {
  rows: number;
  valid: number;
  problems: Problem[];
  byDifficulty: Record<string, number>;
  byTopic: Record<string, number>;
  preview: { new: number; changed: number; unchanged: number; protected: string[]; changed_ids: string[]; new_topics: string[] };
};

type Done = { inserted: number; updated: number; unchanged: number; protected: string[] };

/** Read a JSON array or CSV file into bank-format items (in the browser). */
async function readItems(file: File): Promise<{ items: unknown[]; error?: string }> {
  const text = await file.text();
  if (file.name.toLowerCase().endsWith(".csv")) return csvToQuestions(text);
  try {
    const data: unknown = JSON.parse(text);
    return Array.isArray(data) ? { items: data } : { items: [], error: "The JSON file must be a list [ … ] of questions." };
  } catch {
    return { items: [], error: "This is not valid JSON. Check the file, or save it as .csv." };
  }
}

/** Second copies of an ID are dropped here, because the server checks one batch at a time. */
function dropDuplicateIds(items: unknown[]): { items: unknown[]; problems: Problem[] } {
  const seen = new Set<string>();
  const problems: Problem[] = [];
  const kept = items.filter((it) => {
    const id = it && typeof it === "object" && "id" in it ? String((it as { id: unknown }).id).trim() : "";
    if (!id) return true;
    if (seen.has(id)) {
      problems.push({ id, level: "error", message: "duplicate id in this file (second copy skipped)" });
      return false;
    }
    seen.add(id);
    return true;
  });
  return { items: kept, problems };
}

export function ImportForm({ subjects }: { subjects: Subject[] }) {
  const [subjectId, setSubjectId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const [busy, startTransition] = useTransition();

  const reset = () => {
    setReport(null);
    setDone(null);
    setError("");
  };

  async function runChunks(items: unknown[], apply: boolean, onChunk: (r: ImportChunkResult) => void): Promise<boolean> {
    for (let i = 0; i < items.length; i += CHUNK) {
      setProgress(`${apply ? "Importing" : "Checking"} ${Math.min(i + CHUNK, items.length)} of ${items.length}…`);
      const r = await importChunkAction(subjectId, items.slice(i, i + CHUNK), apply);
      if (!r.ok) {
        setError(r.message ?? "Something went wrong.");
        return false;
      }
      onChunk(r);
    }
    return true;
  }

  function check() {
    reset();
    if (!subjectId || !file) {
      setError("Choose a subject and a file first.");
      return;
    }
    startTransition(async () => {
      const read = await readItems(file);
      if (read.error) {
        setError(read.error);
        return;
      }
      if (read.items.length === 0) {
        setError("The file has no questions.");
        return;
      }
      const { items, problems } = dropDuplicateIds(read.items);
      const r: Report = {
        rows: read.items.length,
        valid: 0,
        problems,
        byDifficulty: { easy: 0, medium: 0, hard: 0 },
        byTopic: {},
        preview: { new: 0, changed: 0, unchanged: 0, protected: [], changed_ids: [], new_topics: [] },
      };
      const ok = await runChunks(items, false, (c) => {
        r.valid += c.valid;
        r.problems.push(...c.problems);
        for (const [k, n] of Object.entries(c.summary.byDifficulty)) r.byDifficulty[k] = (r.byDifficulty[k] ?? 0) + n;
        for (const [k, n] of Object.entries(c.summary.byTopic)) r.byTopic[k] = (r.byTopic[k] ?? 0) + n;
        if (c.preview) {
          r.preview.new += c.preview.new;
          r.preview.changed += c.preview.changed;
          r.preview.unchanged += c.preview.unchanged;
          r.preview.protected.push(...c.preview.protected);
          r.preview.changed_ids.push(...c.preview.changed_ids);
          r.preview.new_topics = [...new Set([...r.preview.new_topics, ...c.preview.new_topics])];
        }
      });
      setProgress("");
      if (ok) setReport(r);
    });
  }

  function apply() {
    if (!file || !report) return;
    startTransition(async () => {
      const { items } = dropDuplicateIds((await readItems(file)).items);
      const d: Done = { inserted: 0, updated: 0, unchanged: 0, protected: [] };
      const ok = await runChunks(items, true, (c) => {
        if (!c.result) return;
        d.inserted += c.result.inserted;
        d.updated += c.result.updated;
        d.unchanged += c.result.unchanged;
        d.protected.push(...c.result.protected_admin_edits);
      });
      setProgress("");
      setDone(d);
      if (ok) setReport(null);
    });
  }

  const errors = report?.problems.filter((p) => p.level === "error") ?? [];
  const warnings = report?.problems.filter((p) => p.level === "warning") ?? [];
  const toWrite = report ? report.preview.new + report.preview.changed : 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
        <label className="block text-sm font-medium">
          Subject
          <select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              reset();
            }}
            className={`mt-1 ${inputClass}`}
          >
            <option value="">Choose…</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code}-…)
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          File (.json or .csv)
          <input
            type="file"
            accept=".json,.csv,application/json,text/csv"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              reset();
            }}
            className="mt-1 block w-full text-sm file:mr-3 file:rounded-control file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-semibold file:text-brand-800"
          />
        </label>
        <button type="button" onClick={check} disabled={busy} className="rounded-control bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          Check file
        </button>
      </div>

      {progress && <p role="status" className="text-sm text-muted">{progress}</p>}
      {error && <p role="alert" className="rounded-control border border-red-200 bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}

      {done && (
        <div role="status" className="rounded-card border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900" data-testid="import-done">
          <p className="font-semibold">Import finished.</p>
          <p>
            {done.inserted} added · {done.updated} updated (new version) · {done.unchanged} unchanged
            {done.protected.length > 0 && ` · ${done.protected.length} skipped because they were edited here`}
          </p>
        </div>
      )}

      {report && (
        <div className="rounded-card border border-line bg-surface p-4 text-sm" data-testid="import-report">
          <h2 className="text-base font-semibold">Dry run: nothing has been saved yet</h2>
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
            <li>{report.rows} rows in the file, {report.valid} valid</li>
            <li>
              Easy {report.byDifficulty.easy} · Medium {report.byDifficulty.medium} · Hard {report.byDifficulty.hard}
            </li>
            <li className="font-medium">
              {report.preview.new} new · {report.preview.changed} changed · {report.preview.unchanged} unchanged
            </li>
            {report.preview.protected.length > 0 && (
              <li className="text-warning">{report.preview.protected.length} will be skipped: edited in the admin panel</li>
            )}
            {report.preview.new_topics.length > 0 && (
              <li className="text-warning sm:col-span-2">New topics will be created: {report.preview.new_topics.join(", ")}</li>
            )}
          </ul>
          <details className="mt-2">
            <summary className="cursor-pointer text-muted">Questions per topic</summary>
            <ul className="mt-1 columns-2 text-xs">
              {Object.entries(report.byTopic).sort().map(([t, n]) => (
                <li key={t}>
                  {t}: {n}
                </li>
              ))}
            </ul>
          </details>
          {report.problems.length > 0 && (
            <div className="mt-3">
              <p className="font-medium">
                {errors.length} error{errors.length === 1 ? "" : "s"} (left out) · {warnings.length} warning{warnings.length === 1 ? "" : "s"} (imported)
              </p>
              <ul className="mt-1 max-h-60 overflow-y-auto rounded-control border border-line p-2 text-xs">
                {[...errors, ...warnings].slice(0, 300).map((p, i) => (
                  <li key={i} className={p.level === "error" ? "text-danger" : "text-warning"}>
                    {p.id}: {p.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button
            type="button"
            onClick={apply}
            disabled={busy || toWrite === 0}
            className="mt-4 rounded-control bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {toWrite === 0 ? "Nothing to import" : `Import ${toWrite} question${toWrite === 1 ? "" : "s"}`}
          </button>
        </div>
      )}
    </div>
  );
}
