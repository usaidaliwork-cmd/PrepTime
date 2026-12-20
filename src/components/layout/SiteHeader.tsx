import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { signOutAction } from "@/features/auth/actions";
import { getCurrentUser } from "@/features/auth/session";
import { siteConfig } from "@/lib/site";
import { MobileMenu } from "./MobileMenu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-4">
        <Link href="/" aria-label={`${siteConfig.name} home`} className="flex items-center gap-2 font-bold text-ink">
          <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-800 to-brand-700 text-sm text-white shadow-sm">
            {siteConfig.shortName}
          </span>
          <span>{siteConfig.name}</span>
        </Link>
        {/* The login state is read per request, so it streams in; the rest of the header is static. */}
        <Suspense fallback={<div className="h-10 w-40" aria-hidden />}>
          <HeaderNav />
        </Suspense>
      </div>
    </header>
  );
}

/** Links that do not fit on small screens are hidden there and listed in the phone menu instead. */
async function HeaderNav() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex items-center gap-1 sm:gap-2">
        <nav className="flex items-center gap-1 sm:gap-2">
          <ButtonLink href="/study-guide" variant="ghost" size="nav" className="hidden md:inline-flex">
            Study guide
          </ButtonLink>
          <ButtonLink href="/aggregate-calculator" variant="ghost" size="nav" className="hidden md:inline-flex">
            Aggregate calculator
          </ButtonLink>
          <ButtonLink href="/login" variant="ghost" size="nav">
            Log in
          </ButtonLink>
          <ButtonLink href="/signup" size="nav">Sign up</ButtonLink>
        </nav>
        <MobileMenu
          className="md:hidden"
          links={[
            { href: "/try", label: "Try 10 questions" },
            { href: "/study-guide", label: "Study guide" },
            { href: "/aggregate-calculator", label: "Aggregate calculator" },
            { href: "/about", label: "About" },
          ]}
        />
      </div>
    );
  }

  const menuLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/tests", label: "Tests" },
    { href: "/progress", label: "Progress" },
    { href: "/history", label: "History" },
    { href: "/study-guide", label: "Study guide" },
    { href: "/aggregate-calculator", label: "Aggregate calculator" },
    { href: "/settings", label: "Settings" },
    ...(user.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];
  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <nav className="flex items-center gap-0.5 sm:gap-2">
        <ButtonLink href="/dashboard" variant="ghost" size="nav">
          Dashboard
        </ButtonLink>
        <ButtonLink href="/tests" variant="ghost" size="nav">
          Tests
        </ButtonLink>
        <ButtonLink href="/progress" variant="ghost" size="nav" className="hidden lg:inline-flex">
          Progress
        </ButtonLink>
        <ButtonLink href="/study-guide" variant="ghost" size="nav" className="hidden lg:inline-flex">
          Study guide
        </ButtonLink>
        <ButtonLink href="/aggregate-calculator" variant="ghost" size="nav" className="hidden lg:inline-flex">
          Aggregate
        </ButtonLink>
        <ButtonLink href="/settings" variant="ghost" size="nav" className="hidden lg:inline-flex">
          Settings
        </ButtonLink>
        {user.role === "admin" ? (
          <ButtonLink href="/admin" variant="ghost" size="nav" className="hidden lg:inline-flex">
            Admin
          </ButtonLink>
        ) : null}
        <form action={signOutAction} className="hidden lg:block">
          <button type="submit" className={buttonClasses("secondary", "nav")}>
            Log out
          </button>
        </form>
      </nav>
      <MobileMenu className="lg:hidden" links={menuLinks} showSignOut />
    </div>
  );
}
