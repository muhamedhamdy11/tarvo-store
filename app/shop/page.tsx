import type { Metadata } from "next";
import { ShopClient } from "@/components/shop/ShopClient";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { getCatalogState, visibleProducts } from "@/lib/catalog/store";
import { localizedNumber } from "@/lib/format";
import { DEFAULT_OG, breadcrumbLd, jsonLdHtml } from "@/lib/seo";
import { serverLang } from "@/lib/lang-server";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await serverLang();
  const en = lang === "en";
  const state = await getCatalogState();
  const items = visibleProducts(state.products);
  // Lists read better without repeating TARVO on every piece.
  const names = items.map((p) => (p.name.ar || "").replace(/\s*TARVO\s*/, " ").trim()).filter(Boolean);
  const count = items.length;
  const namesEn = items.map((p) => (p.name.en || "").replace(/\s*TARVO\s*/, " ").trim()).filter(Boolean);
  const description = en
    ? count
      ? `Shop TARVO drop 001 — ${count} pieces in small runs: ${namesEn.join(", ")}.`
      : "Shop TARVO — pieces in small runs."
    : count
      ? `تسوّق تشكيلة TARVO (تارفو) 001 — ${localizedNumber(count, "ar")} قطع بدفعات صغيرة: ${names.join("، ")}.`
      : "تسوّق تشكيلة TARVO (تارفو) — قطع بدفعات صغيرة.";
  const title = { absolute: en ? "Drop 001 — hoodies and sweatshirts | TARVO" : "التشكيلة 001 — سويتشيرتات وهودي TARVO تارفو" };
  return {
    title,
    description,
    alternates: { canonical: "/shop" },
    openGraph: {
      ...DEFAULT_OG,
      title: en ? "Drop 001 — hoodies and sweatshirts | TARVO" : "التشكيلة 001 — سويتشيرتات وهودي TARVO تارفو",
      description,
      url: "/shop",
    },
  };
}

export default function ShopPage() {
  const jsonLd = breadcrumbLd([
    { name: "الرئيسية", path: "/" },
    { name: "المتجر", path: "/shop" },
  ]);
  return (
    <>
      <ShopClient />
      <RecentlyViewed />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />
    </>
  );
}
