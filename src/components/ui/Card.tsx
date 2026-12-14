import type { ComponentProps } from "react";

type Tone = "default" | "brand" | "soft";

const tones: Record<Tone, string> = {
  default: "border-line bg-surface text-ink",
  brand: "border-brand-800 bg-brand-700 text-white",
  soft: "border-brand-200 bg-brand-50 text-ink",
};

export function Card({
  className = "",
  tone = "default",
  ...props
}: ComponentProps<"div"> & { tone?: Tone }) {
  return (
    <div className={`rounded-card border p-5 shadow-card ${tones[tone]} ${className}`} {...props} />
  );
}
