import type { Metadata } from "next";
import { cookies } from "next/headers";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  return {
    title: ar ? "إتمام الشراء" : "Checkout",
    description: ar
      ? "دفع آمن عند الاستلام — ادفع كاش لما طلبك يوصل."
      : "Secure checkout — cash on delivery, pay when your order arrives.",
    robots: { index: false, follow: false },
  };
}

export default function CheckoutPage() {
  return <CheckoutClient />;
}
