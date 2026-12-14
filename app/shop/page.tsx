import type { Metadata } from "next";
import { ShopClient } from "@/components/shop/ShopClient";
import { RecentlyViewed } from "@/components/RecentlyViewed";

export const metadata: Metadata = {
  title: "The drop",
  description:
    "Shop TARVO Drop 001 — six modern essentials made in small runs in Cairo. Overshirt, heavy tee, wide trouser, long coat, ribbed knit and canvas tote.",
};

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
