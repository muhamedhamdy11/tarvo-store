import type { Metadata } from "next";
import { cookies } from "next/headers";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  return {
    title: ar ? "إتمام الشراء" : "Checkout",
    description: ar
      ? "دفع آمن — بالبطاقة أو المحفظة الإلكترونية أو عند الاستلام."
      : "Secure checkout — pay by card, mobile wallet or cash on delivery.",
    robots: { index: false, follow: false },
  };
}

export default function CheckoutPage() {
  return <CheckoutClient />;
}
