import type { MetadataRoute } from "next";
import { PRIVATE_PREFIXES, SITE_URL } from "@/lib/seo";

/**
 * Served at /robots.txt. Search engines may read the public pages; private pages
 * (which need a login anyway) are skipped. Only the real site is indexed: preview
 * and test deployments ask not to be crawled at all.
 */
export default function robots(): MetadataRoute.Robots {
  // VERCEL_ENV is "production", "preview" or "development" on Vercel, and unset elsewhere.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PREFIXES },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
