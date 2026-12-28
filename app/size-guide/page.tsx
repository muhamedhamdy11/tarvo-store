import type { Metadata } from "next";
import { SizeGuidePageClient } from "./SizeGuidePageClient";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "دليل المقاسات",
  description: "جداول مقاسات TARVO (تارفو) بالسنتيمتر للقطع العلوية والسفلية.",
  alternates: { canonical: "/size-guide" },
  openGraph: {
    ...DEFAULT_OG,
    title: "TARVO تارفو — دليل المقاسات",
    description: "جداول مقاسات TARVO (تارفو) بالسنتيمتر للقطع العلوية والسفلية.",
    url: "/size-guide",
  },
};

export default function SizeGuidePage() {
  return <SizeGuidePageClient />;
}
