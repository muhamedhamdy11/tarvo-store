"use client";

import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";
import { resolveSocialLinks, BRAND } from "@/lib/data";
import { manualWallet } from "@/lib/manual-wallet";
import { buildFaq } from "@/lib/faq";
import { jsonLdHtml } from "@/lib/seo";
import { maxZoneRate, minZoneRate } from "@/lib/shipping";
import { Accordion } from "../Accordion";
import { WaitlistForm } from "@/components/WaitlistForm";

export function Faq() {
  const { t, bi, lang } = useLang();
  const { settings, payment } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);
  const FAQ =
    settings?.faq && settings.faq.length
      ? settings.faq
      : buildFaq(
          {
            shippingFlat: settings?.shippingFlat ?? BRAND.shippingFlat,
            freeShippingThreshold: settings?.freeShippingThreshold ?? 0,
            shippingFrom: minZoneRate(settings),
            shippingTo: maxZoneRate(settings),
            codFee: settings?.codFee ?? BRAND.codFee,
            exchangeFee: settings?.exchangeFee ?? BRAND.exchangeFee,
          },
          payment?.onlineWallet === true,
          manualWallet(settings).active
        );

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((item) => ({
      "@type": "Question",
      name: item.q[lang],
      acceptedAnswer: { "@type": "Answer", text: item.a[lang] },
    })),
  };

  return (
    <>
    <section id="faq" className="section-bone pb-24 md:pb-32">
      <div className="wrap">
        <div className="grid gap-12 border-t border-ink/15 pt-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="eyebrow mb-5">{t("footer.help")}</p>
            <h2 className="display text-h2">
              {lang === "ar" ? (
                <>
                  أسئلة،
                  <br />
                  وإجاباتها.
                </>
              ) : (
                <>
                  Questions,
                  <br />
                  answered.
                </>
              )}
            </h2>
            <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-ink/65">
              {lang === "ar"
                ? "ملقتش اللي بتدور عليه؟ كلّمنا على واتساب وهنرد عليك في نفس يوم العمل غالبًا."
                : "Can't find what you're looking for? Message us on WhatsApp and we'll usually reply the same working day."}
            </p>
            <a
              href={socialLinks.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="link-line mt-4 inline-block text-ink/70"
            >
              {t("footer.whatsapp")}
            </a>
            <div className="mt-8 max-w-sm">
              <WaitlistForm tone="light" />
            </div>
          </div>

          <div className="lg:col-span-8">
            <Accordion items={FAQ} />
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-[10px] tracking-[0.14em] text-ink/65 uppercase">
              <span>{bi({ en: "Cash on delivery", ar: "الدفع عند الاستلام" })}</span>
              <span className="h-1 w-1 rounded-full bg-ink/25" />
              <span>{bi({ en: "14-day exchanges", ar: "استبدال خلال ١٤ يوم" })}</span>
              <span className="h-1 w-1 rounded-full bg-ink/25" />
              <span>{bi({ en: "Designed in Egypt", ar: "مصمّم في مصر" })}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdHtml(faqLd) }}
    />
    </>
  );
}
