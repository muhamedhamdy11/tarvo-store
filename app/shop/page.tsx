import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ShopClient } from "@/components/shop/ShopClient";
import { RecentlyViewed } from "@/components/RecentlyViewed";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  const description = ar
    ? "تسوّق تشكيلة تارفو ٠٠١ — ست أساسيات عصرية بدفعات صغيرة في القاهرة. أوفرشيرت، تيشيرت ثقيل، بنطلون واسع، معطف طويل، تريكو مضلع، وشنطة كانفاس."
    : "Shop TARVO Drop 001 — six modern essentials made in small runs in Cairo. Overshirt, heavy tee, wide trouser, long coat, ribbed knit and canvas tote.";
  return {
    title: ar ? "التشكيلة" : "The drop",
    description,
    openGraph: {
      title: ar ? "تارفو — التشكيلة" : "TARVO — The drop",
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
