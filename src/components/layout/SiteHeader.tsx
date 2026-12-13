import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { signOutAction } from "@/features/auth/actions";
import { getCurrentUser } from "@/features/auth/session";
import { siteConfig } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" aria-label={`${siteConfig.name} home`} className="flex items-center gap-2 font-bold text-ink">
          <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-brand-700 text-sm text-white">
            {siteConfig.shortName}
          </span>
          <span className="hidden sm:inline">{siteConfig.name}</span>
        </Link>
        {/* The login state is read per request, so it streams in; the rest of the header is static. */}
        <Suspense fallback={<div className="h-10 w-40" aria-hidden />}>
          <HeaderNav />
        </Suspense>
      </div>
    </header>
  );
}

async function HeaderNav() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <nav className="flex items-center gap-2">
        <ButtonLink href="/login" variant="ghost">
          Log in
        </ButtonLink>
        <ButtonLink href="/signup">Sign up</ButtonLink>
      </nav>
    );
  }
  return (
    <nav className="flex items-center gap-1 sm:gap-2">
      <ButtonLink href="/dashboard" variant="ghost">
        Dashboard
      </ButtonLink>
      <ButtonLink href="/tests" variant="ghost">
        Tests
      </ButtonLink>
      <ButtonLink href="/progress" variant="ghost" className="hidden md:inline-flex">
        Progress
      </ButtonLink>
      <ButtonLink href="/settings" variant="ghost" className="hidden sm:inline-flex">
        Settings
      </ButtonLink>
      {user.role === "admin" ? (
        <ButtonLink href="/admin" variant="ghost" className="hidden sm:inline-flex">
          Admin
        </ButtonLink>
      ) : null}
      <form action={signOutAction}>
        <button type="submit" className={buttonClasses("secondary")}>
          Log out
        </button>
      </form>
    </nav>
  );
}
