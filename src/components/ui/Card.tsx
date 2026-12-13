import type { ComponentProps } from "react";

type Tone = "default" | "brand";

const tones: Record<Tone, string> = {
  default: "border-line bg-surface text-ink",
  brand: "border-brand-800 bg-brand-700 text-white",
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
