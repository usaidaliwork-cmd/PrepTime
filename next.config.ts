import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const supabaseOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").origin;
  } catch {
    return "";
  }
})();

/**
 * Content-Security-Policy. The browser only ever talks to this site: every
 * Supabase call goes through our server, fonts are self-hosted and KaTeX is
 * bundled. So scripts, styles, images, fonts and connections are limited to
 * 'self', and the site cannot be framed.
 *
 * Scripts also allow 'unsafe-inline' because Next.js puts small inline scripts
 * in every page; the alternative (a nonce per request) would stop public pages
 * from being served from the cache. Injected HTML is prevented at the source
 * instead: React escapes all text and KaTeX runs with trust: false.
 * form-action also allows Supabase and Google because "Sign in with Google"
 * redirects there after a form is sent.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  `form-action 'self' ${supabaseOrigin} https://accounts.google.com`.replace(/\s+/g, " "),
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  // no upgrade-insecure-requests: HSTS already forces https, and the rule breaks the local production build on http://localhost
].join("; ");

/** Security headers for every response. */
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // The study guide is now part of the question book; keep old links and search results working.
    return ["/study-guide", "/downloads/preptime-formula-guide.pdf"].map((source) => ({ source, destination: "/books", permanent: true }));
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

/**
 * Sentry: uploads source maps at build time so error reports show our real
 * code. Only happens when SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT are
 * set (in Vercel); otherwise the build simply skips it.
 */
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  telemetry: false,
});
