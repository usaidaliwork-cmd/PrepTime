"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

const tabs: { href: string; label: string; icon: IconName; also?: string }[] = [
  { href: "/dashboard", label: "Home", icon: "home" },
  { href: "/tests", label: "Tests", icon: "clock" },
  { href: "/progress", label: "Progress", icon: "trend" },
  { href: "/history", label: "History", icon: "list", also: "/results" },
];

export function TabLinks() {
  const pathname = usePathname();
  const on = (p?: string) => p !== undefined && (pathname === p || pathname.startsWith(`${p}/`));
  return (
    <nav data-tab-bar aria-label="Main pages" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid h-16 grid-cols-4">
        {tabs.map((t) => {
          const current = on(t.href) || on(t.also);
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={current ? "page" : undefined} className={`flex h-full flex-col items-center justify-center gap-0.5 text-xs font-semibold ${current ? "text-brand-800" : "text-muted"}`}>
                <span className={`grid h-7 w-14 place-items-center rounded-full ${current ? "bg-brand-100" : ""}`}>
                  <Icon name={t.icon} className="size-5" />
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
