/**
 * Shared SEO helpers for static metadata, Open Graph defaults and JSON-LD.
 * Server-only usage (metadata exports, route components, sitemap).
 */

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://tarvo-store.vercel.app"
).replace(/\/$/, "");

/**
 * Arabic transliteration of the wordmark. Search metadata only - the visible
 * copy keeps TARVO in Latin everywhere.
 */
export const BRAND_AR = "تارفو";

export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "TARVO — أساسيات عصرية. ثقة كل يوم.",
};

export const DEFAULT_OG = {
  type: "website" as const,
  locale: "ar_EG",
  siteName: "TARVO",
  images: [DEFAULT_OG_IMAGE],
};

/** BreadcrumbList JSON-LD. Paths are absolute paths like "/shop". */
export function breadcrumbLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}

/** Serialise JSON-LD safely for inline <script> tags. */
export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
