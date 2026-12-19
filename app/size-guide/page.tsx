import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SizeGuidePageClient } from "./SizeGuidePageClient";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  return {
    title: ar ? "دليل المقاسات" : "Size guide",
    description: ar
      ? "جداول مقاسات TARVO بالسنتيمتر للقطع العلوية والسفلية."
      : "TARVO size charts in centimetres for tops and bottoms.",
  };
}

export default function SizeGuidePage() {
  return <SizeGuidePageClient />;
}
