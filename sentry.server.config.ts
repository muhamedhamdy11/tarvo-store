import * as Sentry from "@sentry/nextjs";

/**
 * Error tracking (server) — env-gated prep.
 * Inert until SENTRY_DSN (or NEXT_PUBLIC_SENTRY_DSN) is set.
 */
const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    tracesSampleRate: 0.1,
  });
}
