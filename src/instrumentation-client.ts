import * as Sentry from "@sentry/nextjs";

/**
 * Error tracking in the browser (Sentry). Off unless NEXT_PUBLIC_SENTRY_DSN is
 * set. Reports go to our own site first (tunnel), which forwards them, so the
 * Content-Security-Policy can stay "this site only".
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    tunnel: true,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
    // send only the error itself: no user details, cookies, headers, form data or query strings
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    tracesSampleRate: 0,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
