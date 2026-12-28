import type { Metadata } from "next";
import { AboutClient } from "./AboutClient";
import { DEFAULT_OG } from "@/lib/seo";
import { serverLang } from "@/lib/lang-server";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await serverLang()) === "en";
  const title = en ? "Our story" : "حكايتنا";
  const description = en
    ? "TARVO — simple everyday clothes with an Egyptian design: chosen fabrics, clean finishing and clear sizing."
    : "TARVO (تارفو) — ملابس كل يوم بسيطة بتصميم مصري: خامات مختارة بعناية، وتشطيب نضيف، ومقاسات واضحة.";
  return {
    title,
    description,
    alternates: { canonical: "/about" },
    openGraph: {
      ...DEFAULT_OG,
      title: en ? "TARVO — Our story" : "TARVO تارفو — حكايتنا",
      description,
      url: "/about",
    },
  };
}

export default function AboutPage() {
  return <AboutClient />;
}
