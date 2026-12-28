import type { Metadata } from "next";
import { AboutClient } from "./AboutClient";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "حكايتنا",
  description:
    "TARVO (تارفو) — ملابس كل يوم بسيطة بتصميم مصري: خامات مختارة بعناية، وتشطيب نضيف، ومقاسات واضحة.",
  alternates: { canonical: "/about" },
  openGraph: {
    ...DEFAULT_OG,
    title: "TARVO تارفو — حكايتنا",
    description:
      "TARVO (تارفو) — ملابس كل يوم بسيطة بتصميم مصري: خامات مختارة بعناية، وتشطيب نضيف، ومقاسات واضحة.",
    url: "/about",
  },
};

export default function AboutPage() {
  return <AboutClient />;
}
