import type { Metadata } from "next";
import { siteConfig } from "./site";

/**
 * Search and link-preview settings.
 *
 * Google treats https://www.preptime.pk as the one real address (the bare domain
 * redirects there), so canonical links and the sitemap always use it, even on
 * preview deployments.
 */
export const SITE_URL = "https://www.preptime.pk";

/** Public pages for the sitemap, most important first. */
export const PUBLIC_PAGES: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/try", priority: 0.9, changeFrequency: "monthly" },
  { path: "/aggregate-calculator", priority: 0.9, changeFrequency: "monthly" },
  { path: "/study-guide", priority: 0.9, changeFrequency: "monthly" },
  { path: "/signup", priority: 0.7, changeFrequency: "yearly" },
  { path: "/about", priority: 0.5, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
];

/** Pages that are private or only make sense after an email link: kept out of search. */
export const PRIVATE_PREFIXES = [
  "/dashboard",
  "/tests",
  "/results",
  "/history",
  "/progress",
  "/settings",
  "/admin",
  "/api/",
  "/auth/",
  "/reset-password",
  "/verify-email",
  "/forgot-password",
];

/**
 * Metadata for a public page: its title and description, a canonical link, and the
 * same text for Facebook/WhatsApp/X link previews (the preview image comes from
 * app/opengraph-image.tsx unless the page has its own).
 */
export function pageMetadata({
  title,
  description,
  path,
  image = "/opengraph-image",
}: {
  title?: string;
  description: string;
  path: string;
  /** The page's preview image; pages with their own opengraph-image file pass its path. */
  image?: string;
}): Metadata {
  const fullTitle = title ? `${title} | ${siteConfig.name}` : siteConfig.title;
  // A page's own openGraph replaces the site-wide one (image included), so always name the image.
  const images = [{ url: image, width: 1200, height: 630, alt: fullTitle }];
  return {
    ...(title ? { title } : { title: { absolute: siteConfig.title } }),
    description,
    alternates: { canonical: path },
    openGraph: { title: fullTitle, description, url: path, siteName: siteConfig.name, type: "website", locale: "en_PK", images },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}

/** For pages that should never show in search results (they are still reachable by link). */
export const noIndex: Metadata["robots"] = { index: false, follow: false };
