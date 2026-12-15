import * as Sentry from "@sentry/nextjs";

/** Loads the matching Sentry config per runtime; both are env-gated no-ops until a DSN exists. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

export const onRequestError: (
  ...args: Parameters<typeof Sentry.captureRequestError>
) => void = (...args) => {
  Sentry.captureRequestError(...args);
};
