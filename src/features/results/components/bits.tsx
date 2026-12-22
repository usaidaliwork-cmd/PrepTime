import { STATUS_LABEL, type Status, type Trend } from "../analysis";

/** A thin horizontal bar showing a percentage, with the number beside it. */
export function AccuracyBar({ value, className = "" }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  const color = v >= 80 ? "bg-brand-600" : v >= 60 ? "bg-accent-500" : "bg-danger";
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <span className="h-2 w-full min-w-12 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className={`block h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
      </span>
      <span className="w-10 shrink-0 text-right tabular-nums">{v}%</span>
    </span>
  );
}

const STATUS_STYLE: Record<Status, string> = {
  strong: "bg-green-50 text-green-800 ring-green-600/30",
  okay: "bg-amber-50 text-amber-900 ring-amber-600/30",
  weak: "bg-red-50 text-red-800 ring-red-600/30",
  "not-enough-data": "bg-slate-50 text-slate-600 ring-slate-400/30",
};
const STATUS_ICON: Record<Status, string> = { strong: "▲", okay: "●", weak: "▼", "not-enough-data": "○" };

/** Strong / Okay / Weak / Not enough data. Always icon + words, never colour alone. */
export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ${STATUS_STYLE[status]}`}>
      <span aria-hidden>{STATUS_ICON[status]}</span>
      {STATUS_LABEL[status]}
    </span>
  );
}

const TREND_TEXT: Record<Trend, { icon: string; label: string; className: string }> = {
  improving: { icon: "↗", label: "Improving", className: "text-green-700" },
  steady: { icon: "→", label: "Steady", className: "text-muted" },
  worse: { icon: "↘", label: "Getting worse", className: "text-red-700" },
};

export function TrendLabel({ trend }: { trend: Trend | null }) {
  if (!trend) return <span className="text-xs text-subtle">Not enough attempts</span>;
  const t = TREND_TEXT[trend];
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${t.className}`}>
      <span aria-hidden>{t.icon}</span> {t.label}
    </span>
  );
}

/**
 * A tiny accuracy-over-time line (0–100%), oldest on the left. One series, so
 * no legend; the last value is drawn as a dot. Screen readers get the numbers.
 */
export function Sparkline({ values, width = 80, height = 24 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return <span className="text-xs text-subtle">—</span>;
  const pad = 3;
  const x = (i: number) => pad + (i * (width - 2 * pad)) / (values.length - 1);
  const y = (v: number) => pad + ((100 - v) * (height - 2 * pad)) / 100;
  const d = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const last = values.length - 1;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Accuracy over the last ${values.length} attempts: ${values.join("%, ")}%`}>
      <line x1={pad} x2={width - pad} y1={y(50)} y2={y(50)} stroke="var(--color-line)" strokeWidth="1" />
      <path d={d} fill="none" stroke="var(--color-brand-600)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last)} cy={y(values[last])} r="3" fill="var(--color-brand-600)" stroke="white" strokeWidth="1.5" />
    </svg>
  );
}
