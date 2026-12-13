"use client";

import { useFormStatus } from "react-dom";
import type { FormState } from "../actions";

/** Field look without a width, for inline forms. */
export const fieldClass =
  "rounded-control border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100";
export const inputClass = `w-full ${fieldClass}`;

/** Small submit button for inline admin forms. */
export function SmallSubmit({ children, pending = "Saving…", variant = "primary" }: { children: React.ReactNode; pending?: string; variant?: "primary" | "secondary" | "danger" }) {
  const { pending: busy } = useFormStatus();
  const style = {
    primary: "bg-brand-600 text-white hover:bg-brand-700",
    secondary: "border border-line bg-surface text-ink hover:bg-canvas",
    danger: "bg-danger text-white hover:bg-red-700",
  }[variant];
  return (
    <button type="submit" disabled={busy} className={`rounded-control px-3 py-2 text-sm font-semibold whitespace-nowrap disabled:opacity-60 ${style}`}>
      {busy ? pending : children}
    </button>
  );
}

/** One-line result of an inline form. */
export function InlineMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "text-success" : "text-danger"}`}>
      {state.message}
    </p>
  );
}

export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-danger">
      {message}
    </p>
  );
}
