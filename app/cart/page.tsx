import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { serverLang } from "@/lib/lang-server";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await serverLang()) === "en";
  return {
    title: en ? "Bag" : "السلة",
    description: en
      ? "Review your pieces at TARVO before you place the order."
      : "راجع قطعك في سلة TARVO قبل إتمام الطلب.",
    alternates: { canonical: "/cart" },
    robots: { index: false, follow: true },
  };
}

export default function CartPage() {
  redirect("/checkout");
}
