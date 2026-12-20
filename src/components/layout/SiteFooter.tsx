import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {siteConfig.copyrightYear} {siteConfig.name}. Independent practice site, not affiliated
          with NUST.
        </p>
        <nav className="flex flex-wrap gap-x-4 gap-y-2">
          <Link href="/try" className="hover:text-ink">
            Try 10 questions
          </Link>
          <Link href="/study-guide" className="hover:text-ink">
            Study guide
          </Link>
          <Link href="/aggregate-calculator" className="hover:text-ink">
            Aggregate calculator
          </Link>
          <Link href="/about" className="hover:text-ink">
            About
          </Link>
          <Link href="/privacy" className="hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-ink">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
