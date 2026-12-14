import type { Metadata } from "next";
import { WishlistPage } from "@/components/WishlistPage";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Your saved TARVO pieces.",
  robots: { index: false, follow: false },
};

export default function WishlistRoute() {
  return <WishlistPage />;
}
