import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "السلة",
  description: "راجع قطعك في سلة TARVO قبل إتمام الطلب.",
  alternates: { canonical: "/cart" },
  robots: { index: false, follow: true },
};

export default function CartPage() {
  redirect("/checkout");
}
