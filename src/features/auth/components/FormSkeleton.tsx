/** Grey placeholder shown for a moment while a form loads. */
export function FormSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-4" aria-hidden>
      <div className="h-12 rounded-control bg-canvas" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-24 rounded bg-canvas" />
          <div className="h-11 rounded-control bg-canvas" />
        </div>
      ))}
      <div className="h-12 rounded-control bg-canvas" />
    </div>
  );
}
