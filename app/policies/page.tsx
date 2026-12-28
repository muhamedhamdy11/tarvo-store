import type { Metadata } from "next";
import { PolicyIndex } from "@/components/policies/PolicyIndex";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "السياسات",
  description:
    "التفاصيل الصغيرة بشكل مفهوم. الشحن والتوصيل، الاسترجاع والاستبدال، الخصوصية والكوكيز، وشروط البيع في TARVO (تارفو).",
  alternates: { canonical: "/policies" },
  openGraph: {
    ...DEFAULT_OG,
    title: "TARVO تارفو — السياسات",
    description: "الشحن، الاسترجاع، الخصوصية وشروط البيع — بكلام واضح.",
    url: "/policies",
  },
};

export default function PoliciesPage() {
  return <PolicyIndex />;
}
