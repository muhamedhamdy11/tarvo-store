import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ShopClient } from "@/components/shop/ShopClient";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { getCatalogState, visibleProducts } from "@/lib/catalog/store";
import { localizedNumber } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  const state = await getCatalogState();
  const items = visibleProducts(state.products);
  const names = items.map((p) => (ar ? p.name.ar : p.name.en)).filter(Boolean);
  const count = items.length;
  const description = count
    ? ar
      ? `تسوّق تشكيلة TARVO ٠٠١ — ${localizedNumber(count, "ar")} قطع بدفعات صغيرة: ${names.join("، ")}.`
      : `Shop TARVO Drop 001 — ${count} ${count === 1 ? "piece" : "pieces"} in small deliberate runs: ${names.join(", ")}.`
    : ar
      ? "تسوّق تشكيلة TARVO — قطع بدفعات صغيرة."
      : "Shop the TARVO collection — small-run pieces.";
  return {
    title: ar ? "التشكيلة" : "The drop",
    description,
    openGraph: {
      title: ar ? "TARVO — التشكيلة" : "TARVO — The drop",
      description,
      type: "website",
    },
  };
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ g?: string; c?: string }>;
}) {
  const sp = await searchParams;
  return (
    <>
      <ShopClient initialGender={sp.g} initialCategory={sp.c} />
      <RecentlyViewed />
    </>
  );
}
