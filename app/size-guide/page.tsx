import type { Metadata } from "next";
import { SizeGuidePageClient } from "./SizeGuidePageClient";
import { DEFAULT_OG } from "@/lib/seo";
import { serverLang } from "@/lib/lang-server";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await serverLang()) === "en";
  const title = en ? "Size guide" : "دليل المقاسات";
  const description = en
    ? "TARVO size charts in centimetres for tops and bottoms."
    : "جداول مقاسات TARVO (تارفو) بالسنتيمتر للقطع العلوية والسفلية.";
  return {
    title,
    description,
    alternates: { canonical: "/size-guide" },
    openGraph: {
      ...DEFAULT_OG,
      title: en ? "TARVO — Size guide" : "TARVO تارفو — دليل المقاسات",
      description,
      url: "/size-guide",
    },
  };
}

export default function SizeGuidePage() {
  return <SizeGuidePageClient />;
}
