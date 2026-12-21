import type { Metadata } from "next";
import { ShopClient } from "@/components/shop/ShopClient";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { getCatalogState, visibleProducts } from "@/lib/catalog/store";
import { localizedNumber } from "@/lib/format";
import { DEFAULT_OG, breadcrumbLd, jsonLdHtml } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const state = await getCatalogState();
  const items = visibleProducts(state.products);
  // Lists read better without repeating TARVO on every piece.
  const names = items.map((p) => (p.name.ar || "").replace(/\s*TARVO\s*/, " ").trim()).filter(Boolean);
  const count = items.length;
  const description = count
    ? `تسوّق تشكيلة TARVO ٠٠١ — ${localizedNumber(count, "ar")} قطع بدفعات صغيرة: ${names.join("، ")}.`
    : "تسوّق تشكيلة TARVO — قطع بدفعات صغيرة.";
  const title = { absolute: "التشكيلة ٠٠١ — سويتشيرتات وهودي TARVO" };
  return {
    title,
    description,
    alternates: { canonical: "/shop" },
    openGraph: {
      ...DEFAULT_OG,
      title: "التشكيلة ٠٠١ — سويتشيرتات وهودي TARVO",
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
