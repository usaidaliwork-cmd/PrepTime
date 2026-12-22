import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { NavLink } from "./NavLink";
import { signOutAction } from "@/features/auth/actions";
import { getCurrentUser } from "@/features/auth/session";
import { siteConfig } from "@/lib/site";
import { MobileMenu } from "./MobileMenu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
        <Link href="/" aria-label={`${siteConfig.name} home`} className="flex items-center gap-2 font-bold text-ink">
          <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-brand-950 text-sm text-accent-400">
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
          <NavLink href="/try" className="hidden md:inline-flex">Try 10 questions</NavLink>
          <NavLink href="/books" className="hidden md:inline-flex">Books</NavLink>
          <NavLink href="/aggregate-calculator" className="hidden md:inline-flex">Aggregate calculator</NavLink>
          <NavLink href="/login">Log in</NavLink>
          <ButtonLink href="/signup" size="nav">Sign up</ButtonLink>
        </nav>
        <MobileMenu
          className="md:hidden"
          links={[
            { href: "/try", label: "Try 10 questions" },
            { href: "/books", label: "Books" },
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
    { href: "/books", label: "Books" },
    { href: "/aggregate-calculator", label: "Aggregate calculator" },
    { href: "/settings", label: "Settings" },
    ...(user.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];
  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <nav className="flex items-center gap-0.5 sm:gap-2">
        <NavLink href="/dashboard" className="hidden md:inline-flex">Dashboard</NavLink>
        <NavLink href="/tests" className="hidden md:inline-flex">Tests</NavLink>
        <NavLink href="/progress" className="hidden lg:inline-flex">Progress</NavLink>
        <NavLink href="/books" className="hidden lg:inline-flex">Books</NavLink>
        <NavLink href="/aggregate-calculator" className="hidden lg:inline-flex">Aggregate</NavLink>
        <NavLink href="/settings" className="hidden lg:inline-flex">Settings</NavLink>
        {user.role === "admin" ? (
          <NavLink href="/admin" className="hidden lg:inline-flex">Admin</NavLink>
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
