import * as Sentry from "@sentry/nextjs";

/**
 * Error tracking on the server (Sentry). Off unless NEXT_PUBLIC_SENTRY_DSN is
 * set, so development and the automated tests send nothing.
 * No personal data is sent (see dataCollection), and no performance tracing.
 */
export async function register() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? "development",
    // send only the error itself: no user details, cookies, headers, form data or query strings
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    tracesSampleRate: 0,
    // receives the browser's error reports on our own address and passes them to Sentry
    integrations: [Sentry.serveTunnelIntegration()],
  });
}

/** Reports errors thrown while rendering pages, server actions and API routes. */
export const onRequestError = Sentry.captureRequestError;
