import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/data";
import { POLICY_SLUGS } from "@/lib/policies";

const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://tarvo.store").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const products = PRODUCTS.map((p) => ({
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
    ...policies,
  ];
}
