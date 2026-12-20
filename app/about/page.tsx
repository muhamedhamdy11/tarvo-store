import type { Metadata } from "next";
import { AboutClient } from "./AboutClient";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "حكايتنا",
  description:
    "TARVO — ملابس كل يوم بسيطة بتصميم مصري: خامات مختارة بعناية، وتشطيب نضيف، ومقاسات واضحة.",
  alternates: { canonical: "/about" },
  openGraph: {
    ...DEFAULT_OG,
    title: "TARVO — حكايتنا",
    description:
      "TARVO — ملابس كل يوم بسيطة بتصميم مصري: خامات مختارة بعناية، وتشطيب نضيف، ومقاسات واضحة.",
    url: "/about",
  },
};

export default function AboutPage() {
  return <AboutClient />;
}
