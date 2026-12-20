import type { Metadata } from "next";
import { WishlistPage } from "@/components/WishlistPage";

export const metadata: Metadata = {
  title: "المفضلة",
  description: "قطعك المحفوظة في TARVO.",
  alternates: { canonical: "/wishlist" },
  robots: { index: false, follow: false },
};

export default function WishlistRoute() {
  return <WishlistPage />;
}
