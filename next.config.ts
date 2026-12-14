import type { NextConfig } from "next";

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
        ],
      },
    ];
  },
  outputFileTracingRoot: process.cwd(),
  devIndicators: false,
};

export default nextConfig;
