import type { Metadata } from "next";
import { FaqClient } from "./FaqClient";
import { buildFaq } from "@/lib/faq";
import { getCatalogState } from "@/lib/catalog/store";
import { BRAND, resolveSocialLinks } from "@/lib/data";
import { manualWallet } from "@/lib/manual-wallet";
import { paymobConfigured } from "@/lib/payments/paymob";
import { maxZoneRate, minZoneRate } from "@/lib/shipping";
import { DEFAULT_OG, breadcrumbLd, jsonLdHtml } from "@/lib/seo";
import { serverLang } from "@/lib/lang-server";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await serverLang()) === "en";
  const title = en ? "FAQ" : "الأسئلة الشائعة";
  const description = en
    ? "Quick answers on shipping, returns, sizing and payment at TARVO."
    : "إجابات سريعة عن الشحن والاسترجاع والمقاسات والدفع في TARVO (تارفو).";
  return {
    title,
    description,
    alternates: { canonical: "/faq" },
    openGraph: { ...DEFAULT_OG, title: `TARVO — ${title}`, description, url: "/faq" },
  };
}

export default async function FaqPage() {
  const state = await getCatalogState();
  const settings = state.settings;
  const socialLinks = resolveSocialLinks(settings);
  const onlineWallet =
    (process.env.PAYMENT_MODE || "demo").toLowerCase() === "paymob" &&
    paymobConfigured();
  const faq =
    settings.faq && settings.faq.length
      ? settings.faq
      : buildFaq(
          {
            freeShippingThreshold: settings.freeShippingThreshold ?? 0,
            shippingFrom: minZoneRate(settings),
            shippingTo: maxZoneRate(settings),
            codFee: settings.codFee ?? BRAND.codFee,
            exchangeFee: settings.exchangeFee ?? BRAND.exchangeFee,
          },
          onlineWallet,
          manualWallet(settings).active
        );

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.q.ar,
      acceptedAnswer: { "@type": "Answer", text: item.a.ar },
    })),
  };
  const breadcrumb = breadcrumbLd([
    { name: "الرئيسية", path: "/" },
    { name: "الأسئلة الشائعة", path: "/faq" },
  ]);

  return (
    <>
      <FaqClient faq={faq} whatsappUrl={socialLinks.whatsappUrl} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(faqLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumb) }}
      />
    </>
  );
}
