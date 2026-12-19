import type { MetadataRoute } from "next";
import { getCatalogProducts } from "@/lib/catalog/store";
import { POLICY_SLUGS } from "@/lib/policies";

const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://tarvo-store.vercel.app").replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const products = (await getCatalogProducts()).filter((p) => !p.hidden).map((p) => ({
    url: `${base}/product/${p.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));
  const policies = POLICY_SLUGS.map((slug) => ({
    url: `${base}/policies/${slug}`,
    lastModified: now,
    changeFrequency: "yearly" as const,
    priority: 0.4,
  }));

  return [
    { url: base, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...products,
    { url: `${base}/policies`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${base}/size-guide`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    ...policies,
  ];
}
