import type { Metadata } from "next";
import { cookies } from "next/headers";
import { WishlistPage } from "@/components/WishlistPage";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  return {
    title: ar ? "المفضلة" : "Wishlist",
    description: ar ? "قطعك المحفوظة في تارفو." : "Your saved TARVO pieces.",
    robots: { index: false, follow: false },
  };
}

export default function WishlistRoute() {
  return <WishlistPage />;
}
