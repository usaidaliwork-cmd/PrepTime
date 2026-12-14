import Image from "next/image";
import campus from "@/assets/campus.webp";
import { Card } from "@/components/ui/Card";

/** Centered card layout used by all login / sign-up pages, over a faint campus photo. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative isolate overflow-hidden">
      <Image src={campus} alt="" fill sizes="100vw" placeholder="blur" className="-z-20 object-cover object-[center_35%] opacity-[0.12]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-50/70 via-canvas/50 to-canvas" />
      <div aria-hidden className="absolute -top-24 -right-24 -z-10 size-72 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle ? <p className="mt-1 text-muted">{subtitle}</p> : null}
        <Card className="mt-6 shadow-lg">{children}</Card>
        {footer ? <div className="mt-6 text-center text-sm text-muted">{footer}</div> : null}
      </div>
    </div>
  );
}
