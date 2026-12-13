"use client";

import { useFormStatus } from "react-dom";
import { buttonClasses } from "./Button";

type Props = {
  children: React.ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "ghost" | "inverse" | "danger";
  className?: string;
};

/** A submit button that disables itself and shows progress while the form is sending. */
export function SubmitButton({ children, pendingText = "Please wait…", variant = "primary", className = "" }: Props) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={buttonClasses(variant, "lg", className)}>
      {pending ? pendingText : children}
    </button>
  );
}
