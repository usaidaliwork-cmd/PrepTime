"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { signOutAction } from "@/features/auth/actions";

export type MenuLink = { href: string; label: string };

/**
 * The phone menu: a button that opens a full-width list of the pages the header
 * has no room for. It closes when a link is followed, on Escape, or on a tap
 * outside it. `className` sets the screen sizes it shows on (e.g. "lg:hidden").
 */
export function MobileMenu({ links, showSignOut, className = "" }: { links: MenuLink[]; showSignOut?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // Following a link changes the page without a reload, so close the menu then.
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={root} className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        className="grid size-10 place-items-center rounded-control text-ink hover:bg-canvas"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {open ? (
        <nav id={panelId} aria-label="Menu" className="absolute inset-x-0 top-full border-b border-line bg-surface shadow-lg">
          <ul className="mx-auto max-w-5xl px-3 py-2">
            {links.map((l) => {
              const current = pathname === l.href || pathname.startsWith(`${l.href}/`);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={current ? "page" : undefined}
                    className={`flex h-12 items-center rounded-control px-3 font-semibold hover:bg-canvas ${current ? "bg-brand-50 text-brand-800" : "text-ink"}`}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
            {showSignOut ? (
              <li className="mt-1 border-t border-line pt-1">
                <form action={signOutAction}>
                  <button type="submit" className="flex h-12 w-full items-center rounded-control px-3 font-semibold text-muted hover:bg-canvas">
                    Log out
                  </button>
                </form>
              </li>
            ) : null}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
