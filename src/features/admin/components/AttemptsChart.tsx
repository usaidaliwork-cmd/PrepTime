"use client";

import { useState } from "react";

type Day = { date: string; started: number; finished: number };

const W = 1000;
const H = 240;
const PAD = { top: 12, right: 8, bottom: 22, left: 30 };

function niceMax(n: number): number {
  if (n <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(n));
  return Math.ceil(n / step) * step;
}

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Tests started per day (single series, plain SVG) with a hover/tap tooltip and a table view. */
export function AttemptsChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...days.map((d) => d.started)));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / days.length;
  const barW = Math.max(2, slot - 2); // 2px gap between bars
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const total = days.reduce((n, d) => n + d.started, 0);
  const a = active === null ? null : days[active];

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Tests started per day over the last ${days.length} days: ${total} in total.`}
          onMouseLeave={() => setActive(null)}
        >
          {[0, max / 2, max].map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeWidth={1} />
              <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="#64748b">
                {v}
              </text>
            </g>
          ))}
          {days.map((d, i) => {
            const x = PAD.left + i * slot + 1;
            const h = Math.max(0, y(0) - y(d.started));
            const r = Math.min(4, barW / 2, h);
            return (
              <g key={d.date}>
                {h > 0 && (
                  <path
                    d={`M${x},${y(0)} V${y(0) - h + r} Q${x},${y(0) - h} ${x + r},${y(0) - h} H${x + barW - r} Q${x + barW},${y(0) - h} ${x + barW},${y(0) - h + r} V${y(0)} Z`}
                    fill="#059669"
                    opacity={active === null || active === i ? 1 : 0.45}
                  />
                )}
                {/* hit area bigger than the bar */}
                <rect
                  x={PAD.left + i * slot}
                  y={PAD.top}
                  width={slot}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => setActive(i)}
                />
              </g>
            );
          })}
          {[0, Math.floor(days.length / 2), days.length - 1].map((i) => (
            <text key={i} x={PAD.left + i * slot + slot / 2} y={H - 6} textAnchor="middle" fontSize={11} fill="#64748b">
              {shortDate(days[i].date)}
            </text>
          ))}
        </svg>
        {a && active !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 rounded-control border border-line bg-surface px-2 py-1 text-xs shadow-card"
            style={{ left: `${Math.min(80, Math.max(0, ((PAD.left + active * slot) / W) * 100 - 8))}%` }}
          >
            <p className="font-semibold">{shortDate(a.date)}</p>
            <p>
              {a.started} started · {a.finished} finished
            </p>
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted">Show as a table</summary>
        <table className="mt-2 w-full max-w-sm text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-1 font-medium">Date</th>
              <th className="py-1 text-right font-medium">Started</th>
              <th className="py-1 text-right font-medium">Finished</th>
            </tr>
          </thead>
          <tbody>
            {days.filter((d) => d.started || d.finished).map((d) => (
              <tr key={d.date} className="border-t border-line">
                <td className="py-1">{shortDate(d.date)}</td>
                <td className="py-1 text-right tabular-nums">{d.started}</td>
                <td className="py-1 text-right tabular-nums">{d.finished}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
