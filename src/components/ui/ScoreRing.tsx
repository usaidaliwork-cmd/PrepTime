import type { ReactNode } from "react";

/** A circle that fills with the percentage. The number inside is the real information; the ring is decoration. */
export function ScoreRing({
  value,
  size = 112,
  stroke = 10,
  track = "var(--color-line)",
  color = "var(--color-brand-600)",
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  track?: string;
  color?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg aria-hidden width={size} height={size} className="absolute inset-0 -rotate-90" fill="none" strokeWidth={stroke}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} />
        {v > 0 && (
          <circle
            className="ring-fill"
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeLinecap="round"
            strokeDasharray={length}
            strokeDashoffset={length * (1 - v / 100)}
            style={{ "--ring-length": length } as React.CSSProperties}
          />
        )}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}
