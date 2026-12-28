import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

/**
 * Uploaded product photos live in Supabase Storage and are served from the
 * project's public URL, so next/image needs that host whitelisted.
 */
function supabaseHost(): string {
  for (const raw of [
    process.env.SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  ]) {
    if (!raw) continue;
    try {
      return new URL(raw).hostname;
    } catch {
      // ignore malformed values
    }
  }
  return "";
}

const host = supabaseHost();

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**.supabase.in" },
      ...(host ? [{ protocol: "https" as const, hostname: host }] : []),
    ],
  },
  poweredByHeader: false,
  // Old Collection 001 slugs stay reachable for shared links and search.
  async redirects() {
    return [
      { source: "/product/the-heavy-hoodie", destination: "/product/balanced-fit-hoodie", permanent: true },
      { source: "/product/oversized-hoodie", destination: "/product/balanced-fit-hoodie", permanent: true },
      { source: "/product/the-half-zip", destination: "/product/half-zip-sweatshirt", permanent: true },
      { source: "/product/the-crewneck", destination: "/product/crewneck-sweatshirt", permanent: true },
      { source: "/product/the-wide-sweatpant", destination: "/product/wide-leg-sweatpants", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            // Enforced (Dec 2026) after a report-only observation period.
            // 'unsafe-inline' is required by Next's inline scripts and
            // React style attributes; the value is in the external-host
            // allowlists (Supabase media, GA/Meta after consent).
            // Violations still report to /api/csp-report for monitoring.
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://cloud.umami.is https://www.googletagmanager.com https://connect.facebook.net https://challenges.cloudflare.com",
              "script-src-attr 'none'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https://*.supabase.co https://*.supabase.in https://www.facebook.com https://connect.facebook.net",
              "font-src 'self' data:",
              "connect-src 'self' https://cloud.umami.is https://*.supabase.co https://*.supabase.in wss://*.supabase.co https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com https://www.facebook.com https://*.ingest.sentry.io https://*.ingest.de.sentry.io https://challenges.cloudflare.com",
              "media-src 'self' data: blob: https://*.supabase.co https://*.supabase.in",
              "worker-src 'self' blob:",
              "manifest-src 'self'",
              "frame-src 'self' https://www.facebook.com https://challenges.cloudflare.com",
              "form-action 'self' https://www.facebook.com",
              "base-uri 'self'",
              "object-src 'none'",
              "frame-ancestors 'none'",
              "upgrade-insecure-requests",
              "report-uri /api/csp-report",
            ].join("; "),
          },
        ],
      },
    ];
  },
  outputFileTracingRoot: process.cwd(),
  devIndicators: false,
};

// Env-gated error tracking prep: inert until a Sentry DSN is configured.
export default withSentryConfig(nextConfig, { silent: true });
