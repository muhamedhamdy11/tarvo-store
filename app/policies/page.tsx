import type { Metadata } from "next";
import { cookies } from "next/headers";
import { PolicyIndex } from "@/components/policies/PolicyIndex";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const lang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";
  const ar = lang === "ar";

  return {
    title: ar
      ? "السياسات — الشحن والاسترجاع والخصوصية"
      : "Policies — Shipping, returns, privacy & terms",
    description: ar
      ? "التفاصيل الصغيرة بشكل مفهوم. الشحن والتوصيل، الاسترجاع والاستبدال، الخصوصية والكوكيز، وشروط البيع في تارفو."
      : "The fine print, made readable. Shipping and delivery, returns and exchanges, privacy and cookies, and the terms of sale for TARVO.",
    alternates: { canonical: "/policies" },
    openGraph: {
      title: ar ? "تارفو — السياسات" : "TARVO — Policies",
      description: ar
        ? "الشحن، الاسترجاع، الخصوصية وشروط البيع — بكلام واضح."
        : "Shipping, returns, privacy and terms of sale — written in plain language.",
      url: "/policies",
      type: "website",
    },
  };
}

export default function PoliciesPage() {
  return <PolicyIndex />;
}
