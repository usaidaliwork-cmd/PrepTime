type Props = { message?: string; ok?: boolean };

/** Success or error message at the top of a form. Announced to screen readers. */
export function FormMessage({ message, ok }: Props) {
  if (!message) return null;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-control border px-3 py-2 text-sm ${
        ok ? "border-brand-200 bg-brand-50 text-brand-800" : "border-red-200 bg-red-50 text-danger"
      }`}
    >
      {message}
    </p>
  );
}
