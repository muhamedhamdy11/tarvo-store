import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
  devIndicators: false,
};

export default nextConfig;
