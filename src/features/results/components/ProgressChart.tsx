"use client";

import { useId, useState } from "react";

export type ChartPoint = { id: string; label: string; date: string; value: number };

/**
 * Score (%) over time, one point per finished test, oldest on the left.
 * One series, so no legend. Hover (or tap / keyboard focus) a point to see the
 * test, date and score; a table with the same numbers is one click away.
 */
export function ProgressChart({ points }: { points: ChartPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const titleId = useId();
  if (points.length === 0) return null;

  const width = 640;
  const height = 220;
  const m = { top: 14, right: 16, bottom: 26, left: 36 };
  const plotW = width - m.left - m.right;
  const plotH = height - m.top - m.bottom;
  const x = (i: number) => m.left + (points.length === 1 ? plotW / 2 : (i * plotW) / (points.length - 1));
  const y = (v: number) => m.top + ((100 - v) * plotH) / 100;
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const step = points.length > 1 ? plotW / (points.length - 1) : plotW;
  const a = active === null ? null : points[active];

  return (
    <figure>
      <figcaption id={titleId} className="sr-only">
        Your score in each finished test, from oldest to newest
      </figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-labelledby={titleId} onMouseLeave={() => setActive(null)}>
          {/* recessive grid: 0, 50, 100 */}
          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeWidth="1" />
              <text x={m.left - 6} y={y(v)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--color-muted)">
                {v}%
              </text>
            </g>
          ))}
          <text x={m.left} y={height - 6} fontSize="11" fill="var(--color-muted)">
            {points[0].date}
          </text>
          {points.length > 1 && (
            <text x={width - m.right} y={height - 6} textAnchor="end" fontSize="11" fill="var(--color-muted)">
              {points[points.length - 1].date}
            </text>
          )}

          {a && active !== null && (
            <line x1={x(active)} x2={x(active)} y1={m.top} y2={m.top + plotH} stroke="var(--color-subtle)" strokeWidth="1" strokeDasharray="3 3" />
          )}
          {points.length > 1 && <path d={`${path} L${x(points.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`} fill="var(--color-brand-100)" opacity="0.55" />}
          <path d={path} fill="none" stroke="var(--color-brand-600)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => (
            <circle
              key={p.id}
              cx={x(i)}
              cy={y(p.value)}
              r={active === i ? 6 : 4}
              fill="var(--color-brand-600)"
              stroke="var(--color-surface)"
              strokeWidth="2"
            />
          ))}
          {/* invisible hit areas, wider than the dots */}
          {points.map((p, i) => (
            <rect
              key={`hit-${p.id}`}
              x={x(i) - step / 2}
              y={m.top}
              width={Math.max(step, 16)}
              height={plotH}
              fill="transparent"
              tabIndex={0}
              aria-label={`${p.label}, ${p.date}: ${p.value}%`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(i)}
            />
          ))}
        </svg>
        {a && active !== null && (
          <div
            className="pointer-events-none absolute top-0 rounded-control border border-line bg-surface px-2.5 py-1.5 text-xs shadow-card"
            style={{
              left: `${(x(active) / width) * 100}%`,
              transform: `translateX(${active > points.length / 2 ? "-105%" : "5%"})`,
            }}
            role="status"
          >
            <p className="font-semibold text-ink">{a.value}%</p>
            <p className="text-muted">{a.label}</p>
            <p className="text-muted">{a.date}</p>
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted">Show as a table</summary>
        <table className="mt-2 w-full">
          <thead>
            <tr className="border-b border-line text-left text-muted">
              <th className="py-1 font-medium">Date</th>
              <th className="py-1 font-medium">Test</th>
              <th className="py-1 text-right font-medium">Score</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0">
                <td className="py-1">{p.date}</td>
                <td className="py-1">{p.label}</td>
                <td className="py-1 text-right tabular-nums">{p.value}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
