"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** A header link that shows which page you are on. */
export function NavLink({ href, className = "inline-flex", children }: { href: string; className?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={`h-10 items-center rounded-control px-3 text-sm font-semibold whitespace-nowrap transition-colors ${
        current ? "bg-brand-50 text-brand-800" : "text-muted hover:bg-canvas hover:text-ink"
      } ${className}`}
    >
      {children}
    </Link>
  );
}
