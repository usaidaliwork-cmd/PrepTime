import Link from "next/link";
import { siteConfig } from "@/lib/site";

const groups = [
  {
    title: "Practise",
    links: [
      { href: "/try", label: "Try 10 questions" },
      { href: "/tests", label: "Mock tests" },
      { href: "/books", label: "Books" },
      { href: "/aggregate-calculator", label: "Aggregate calculator" },
    ],
  },
  {
    title: "This site",
    links: [
      { href: "/about", label: "About" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-brand-950 text-sm text-brand-100">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-10 sm:grid-cols-[1fr_auto_auto] sm:gap-16">
        <div className="col-span-2 sm:col-span-1">
          <p className="text-base font-bold text-white">{siteConfig.name}</p>
          <p className="mt-2 max-w-xs">Free practice for the NUST Entry Test, Engineering. An independent site, not affiliated with NUST.</p>
          <p className="mt-4 text-brand-200/80">
            © {siteConfig.copyrightYear} {siteConfig.name}
          </p>
        </div>
        {groups.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <p className="font-semibold text-white">{g.title}</p>
            <ul className="mt-1">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block py-1.5 hover:text-white hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
