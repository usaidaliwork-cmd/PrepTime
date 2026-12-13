/** Small icons for the exam screen buttons (drawn here, no icon library). */

type IconProps = { className?: string };
const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const SaveIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} aria-hidden>
    <path d="M5 3h11l3 3v15H5z" />
    <path d="M8 3v5h8V3M8 21v-7h8v7" />
  </svg>
);
export const NextIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <path d="M7 4l12 8-12 8z" fill="currentColor" />
  </svg>
);
export const PrevIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <path d="M17 4L5 12l12 8z" fill="currentColor" />
  </svg>
);
export const ReviewIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} aria-hidden>
    <path d="M6 2h9l4 4v16H6z" />
    <path d="M9 10h7M9 14h7M9 18h4" />
  </svg>
);
export const NextSectionIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} aria-hidden>
    <path d="M4 18c0-6 4-9 11-9h4" />
    <path d="M15 5l4 4-4 4" />
  </svg>
);
export const PrevSectionIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} aria-hidden>
    <path d="M20 18c0-6-4-9-11-9H5" />
    <path d="M9 5L5 9l4 4" />
  </svg>
);
export const FirstIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <path d="M5 4h2.5v16H5z M20 4L8.5 12 20 20z" fill="currentColor" />
  </svg>
);
export const LastIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <path d="M16.5 4H19v16h-2.5z M4 4l11.5 8L4 20z" fill="currentColor" />
  </svg>
);
export const HelpIcon = ({ className }: IconProps) => (
  <svg {...base} className={className} aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7" />
    <circle cx="12" cy="17.2" r=".6" fill="currentColor" />
  </svg>
);
export const MoreIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <circle cx="5" cy="12" r="2" fill="currentColor" />
    <circle cx="12" cy="12" r="2" fill="currentColor" />
    <circle cx="19" cy="12" r="2" fill="currentColor" />
  </svg>
);
export const CollapseIcon = ({ className, collapsed }: IconProps & { collapsed: boolean }) => (
  <svg viewBox="0 0 16 16" className={className} aria-hidden>
    <rect x="1" y="1" width="14" height="14" rx="2" fill="currentColor" />
    <rect x="4" y="7" width="8" height="2" fill="white" />
    {collapsed && <rect x="7" y="4" width="2" height="8" fill="white" />}
  </svg>
);

/** The analog clock beside the timer. Hands follow the real time remaining. */
export function ClockIcon({ minutes, className }: { minutes: number; className?: string }) {
  const minuteAngle = ((60 - (minutes % 60)) % 60) * 6;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <circle cx="24" cy="24" r="21" fill="white" stroke="#333" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="24" y1="5" x2="24" y2={i % 3 === 0 ? 9 : 7} stroke="#333" strokeWidth={i % 3 === 0 ? 2 : 1}
          transform={`rotate(${i * 30} 24 24)`} />
      ))}
      <line x1="24" y1="24" x2="24" y2="13" stroke="#111" strokeWidth="2.5" strokeLinecap="round" transform="rotate(330 24 24)" />
      <line x1="24" y1="24" x2="24" y2="8" stroke="#111" strokeWidth="1.5" strokeLinecap="round" transform={`rotate(${minuteAngle} 24 24)`} />
      <circle cx="24" cy="24" r="1.8" fill="#111" />
    </svg>
  );
}
