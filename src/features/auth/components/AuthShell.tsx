import Image from "next/image";
import campus from "@/assets/campus.webp";
import { GraphPaper } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";

const reasons = [
  "Full mocks: 200 questions in 180 minutes, on an exam-style screen",
  "A worked solution for every question",
  "Your weak topics, and one-click practice for them",
];

/** Layout of all login / sign-up pages: the form, with what the account gives you beside it on wide screens. */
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
    <div className="grid min-h-[calc(100svh-3.5rem)] lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative isolate hidden overflow-hidden bg-brand-950 text-white lg:block">
        <Image src={campus} alt="" fill sizes="50vw" placeholder="blur" className="-z-20 object-cover object-[center_35%] opacity-25 mix-blend-luminosity" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-950 to-brand-950/40" />
        <GraphPaper />
        <div className="flex h-full max-w-xl flex-col justify-end p-12">
          <p className="text-4xl leading-tight font-bold tracking-tight">
            Practise for NET <span className="text-accent-400">the way you will take it.</span>
          </p>
          <ul className="mt-8 space-y-4 text-brand-100">
            {reasons.map((r) => (
              <li key={r} className="flex gap-3">
                <Icon name="check" className="mt-0.5 size-5 shrink-0 text-accent-400" />
                {r}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm font-semibold">Totally free until August 2027.</p>
        </div>
      </aside>
      <div className="flex items-start justify-center bg-surface px-4 py-10 sm:items-center sm:py-14">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-bold">{title}</h1>
          {subtitle ? <p className="mt-1.5 text-muted">{subtitle}</p> : null}
          <div className="mt-8">{children}</div>
          {footer ? <div className="mt-8 border-t border-line pt-6 text-sm text-muted">{footer}</div> : null}
        </div>
      </div>
    </div>
  );
}
