"use client";

import { useId, useState } from "react";
import { computeAggregate, fmt, MIN_PERCENT, NET_TOTAL, netNeededFor, percentOf, WEIGHTS, type Marks } from "./calc";

const TARGETS = [70, 75, 80, 85];

function toNumber(s: string): number {
  return s.trim() === "" ? Number.NaN : Number(s);
}

/** The NUST aggregate calculator. Everything is worked out in the browser; nothing is sent anywhere. */
export function AggregateCalculator() {
  const [sscObtained, setSscObtained] = useState("");
  const [sscTotal, setSscTotal] = useState("1100");
  const [hsscObtained, setHsscObtained] = useState("");
  const [hsscTotal, setHsscTotal] = useState("1100");
  const [net, setNet] = useState("");
  const [target, setTarget] = useState("75");

  const ssc: Marks = { obtained: toNumber(sscObtained), total: toNumber(sscTotal) };
  const hssc: Marks = { obtained: toNumber(hsscObtained), total: toNumber(hsscTotal) };
  const sscOk = percentOf(ssc) !== null;
  const hsscOk = percentOf(hssc) !== null;
  const netValue = toNumber(net);
  const result = computeAggregate(ssc, hssc, netValue);
  const needed = netNeededFor(toNumber(target), ssc, hssc);

  const sscError = sscObtained !== "" && !sscOk ? "Check these marks: obtained must be between 0 and the total." : undefined;
  const hsscError = hsscObtained !== "" && !hsscOk ? "Check these marks: obtained must be between 0 and the total." : undefined;
  const netError = net !== "" && (Number.isNaN(netValue) || netValue < 0 || netValue > NET_TOTAL) ? `Enter a score from 0 to ${NET_TOTAL}.` : undefined;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      {/* ---------- inputs ---------- */}
      <div className="rounded-card border border-line bg-surface p-5 shadow-card">
        <h2 className="font-semibold">Your marks</h2>
        <MarksRow
          label="Matric / SSC"
          weight={WEIGHTS.ssc}
          obtained={sscObtained}
          total={sscTotal}
          onObtained={setSscObtained}
          onTotal={setSscTotal}
          error={sscError}
        />
        <MarksRow
          label="FSc / HSSC"
          weight={WEIGHTS.hssc}
          obtained={hsscObtained}
          total={hsscTotal}
          onObtained={setHsscObtained}
          onTotal={setHsscTotal}
          error={hsscError}
          hint="Full result not out yet? Use your Part-1 marks with total 550."
        />
        <NumberField
          label={`NET score (out of ${NET_TOTAL})`}
          badge={`${WEIGHTS.net * 100}%`}
          value={net}
          onChange={setNet}
          error={netError}
          hint="Leave empty if you have not taken NET yet: see the score you need below."
          max={NET_TOTAL}
        />
        <p className="mt-4 text-xs text-muted">
          A-levels? Enter your IBCC equivalence percentage as marks out of 100.
        </p>
      </div>

      {/* ---------- results ---------- */}
      <div className="space-y-4">
        <div className="rounded-card bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 p-5 text-white shadow-lg" aria-live="polite">
          <h2 className="text-sm font-semibold text-brand-100">Your aggregate</h2>
          {result ? (
            <>
              <p className="mt-1 text-5xl font-bold tabular-nums">{fmt(result.aggregate)}%</p>
              <ul className="mt-4 space-y-2 text-sm">
                <Part label="NET" detail={`${fmt(result.netPercent)}% × 75%`} points={result.parts.net} max={75} />
                <Part label="FSc / HSSC" detail={`${fmt(result.hsscPercent)}% × 15%`} points={result.parts.hssc} max={15} />
                <Part label="Matric / SSC" detail={`${fmt(result.sscPercent)}% × 10%`} points={result.parts.ssc} max={10} />
              </ul>
            </>
          ) : (
            <p className="mt-2 text-brand-100">Enter your Matric, FSc and NET marks to see your aggregate.</p>
          )}
        </div>

        {result && result.ineligible.length > 0 && (
          <p role="alert" className="rounded-control border border-red-200 bg-red-50 px-3 py-2 text-sm text-danger">
            NUST asks for at least {MIN_PERCENT}% in {result.ineligible.map((p) => (p === "ssc" ? "Matric" : "FSc")).join(" and ")} for engineering.
            Check the eligibility rules on NUST&apos;s website.
          </p>
        )}

        <div className="rounded-card border border-line bg-surface p-5 shadow-card">
          <h2 className="font-semibold">What NET score do I need?</h2>
          <label className="mt-3 block text-sm font-medium" htmlFor="target">
            Target aggregate (%)
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <input
              id="target"
              type="number"
              inputMode="decimal"
              min={1}
              max={100}
              step="0.01"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="h-10 w-24 rounded-control border border-line bg-surface px-3 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
            {TARGETS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTarget(String(t))}
                aria-pressed={target === String(t)}
                className={`h-9 rounded-full border px-3 text-sm font-semibold ${
                  target === String(t) ? "border-brand-700 bg-brand-700 text-white" : "border-line text-ink hover:bg-canvas"
                }`}
              >
                {t}%
              </button>
            ))}
          </div>
          <div className="mt-4 text-sm" aria-live="polite">
            {!sscOk || !hsscOk ? (
              <p className="text-muted">Enter your Matric and FSc marks first.</p>
            ) : needed === null ? (
              <p className="text-muted">Enter a target between 1 and 100.</p>
            ) : needed.kind === "ok" ? (
              <p>
                You need about{" "}
                <strong className="text-2xl text-brand-700 tabular-nums">
                  {needed.score}/{NET_TOTAL}
                </strong>{" "}
                in NET ({fmt((needed.score / NET_TOTAL) * 100)}%).
              </p>
            ) : needed.kind === "already" ? (
              <p>Your school marks already cover this target.</p>
            ) : (
              <p>
                Not reachable with these marks: even {NET_TOTAL}/{NET_TOTAL} gives {fmt(needed.best)}%.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MarksRow(props: {
  label: string;
  weight: number;
  obtained: string;
  total: string;
  onObtained: (v: string) => void;
  onTotal: (v: string) => void;
  error?: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <fieldset className="mt-4">
      <legend className="flex items-center gap-2 text-sm font-medium">
        {props.label} <Badge>{props.weight * 100}%</Badge>
      </legend>
      <div className="mt-1 grid grid-cols-2 gap-2">
        <div>
          <label htmlFor={`${id}-o`} className="text-xs text-muted">
            Marks obtained
          </label>
          <Input id={`${id}-o`} value={props.obtained} onChange={props.onObtained} invalid={!!props.error} describedBy={props.error ? `${id}-e` : undefined} />
        </div>
        <div>
          <label htmlFor={`${id}-t`} className="text-xs text-muted">
            Total marks
          </label>
          <Input id={`${id}-t`} value={props.total} onChange={props.onTotal} />
        </div>
      </div>
      {props.error ? (
        <p id={`${id}-e`} className="mt-1 text-sm text-danger">
          {props.error}
        </p>
      ) : props.hint ? (
        <p className="mt-1 text-xs text-muted">{props.hint}</p>
      ) : null}
    </fieldset>
  );
}

function NumberField(props: { label: string; badge: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; max: number }) {
  const id = useId();
  return (
    <div className="mt-4">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
        {props.label} <Badge>{props.badge}</Badge>
      </label>
      <Input id={id} value={props.value} onChange={props.onChange} invalid={!!props.error} describedBy={props.error ? `${id}-e` : undefined} max={props.max} />
      {props.error ? (
        <p id={`${id}-e`} className="mt-1 text-sm text-danger">
          {props.error}
        </p>
      ) : props.hint ? (
        <p className="mt-1 text-xs text-muted">{props.hint}</p>
      ) : null}
    </div>
  );
}

function Input(props: { id: string; value: string; onChange: (v: string) => void; invalid?: boolean; describedBy?: string; max?: number }) {
  return (
    <input
      id={props.id}
      type="number"
      inputMode="decimal"
      min={0}
      max={props.max}
      step="any"
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      aria-invalid={props.invalid || undefined}
      aria-describedby={props.describedBy}
      className={`mt-1 h-11 w-full rounded-control border bg-surface px-3 text-base text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 ${
        props.invalid ? "border-danger" : "border-line"
      }`}
    />
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-800">{children}</span>;
}

function Part({ label, detail, points, max }: { label: string; detail: string; points: number; max: number }) {
  return (
    <li>
      <div className="flex justify-between gap-2">
        <span>
          {label} <span className="text-brand-100">· {detail}</span>
        </span>
        <span className="font-semibold tabular-nums">
          {fmt(points)} / {max}
        </span>
      </div>
      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/20" aria-hidden>
        <span className="block h-full rounded-full bg-accent-400" style={{ width: `${(points / max) * 100}%` }} />
      </span>
    </li>
  );
}
