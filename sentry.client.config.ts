import * as Sentry from "@sentry/nextjs";

/**
 * Error tracking (client) — env-gated prep.
 * Inert until NEXT_PUBLIC_SENTRY_DSN is set (owner creates a free
 * Sentry project at launch and pastes the DSN into Vercel + .env.local).
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
  });
}
