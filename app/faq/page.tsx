import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Accordion } from "@/components/Accordion";
import { buildFaq } from "@/lib/faq";
import { getCatalogState } from "@/lib/catalog/store";
import { BRAND, resolveSocialLinks } from "@/lib/data";
import { manualWallet } from "@/lib/manual-wallet";
import { paymobConfigured } from "@/lib/payments/paymob";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  return {
    title: ar ? "الأسئلة الشائعة" : "FAQ",
    description: ar
      ? "إجابات سريعة عن الشحن والاسترجاع والمقاسات والدفع في TARVO."
      : "Quick answers on shipping, returns, sizing and payment at TARVO.",
  };
}

export default async function FaqPage() {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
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
            shippingFlat: settings.shippingFlat ?? BRAND.shippingFlat,
            codFee: settings.codFee ?? BRAND.codFee,
            exchangeFee: settings.exchangeFee ?? BRAND.exchangeFee,
          },
          onlineWallet,
          manualWallet(settings).active
        );

  return (
    <>
      <section className="pb-12 pt-[124px] md:pt-[148px]">
        <div className="wrap">
          <p className="eyebrow">
            <span className="dot-live" />
            {ar ? "المساعدة" : "Help"}
          </p>
          <h1 className="display mt-4 text-[clamp(2.2rem,6vw,4rem)]">
            {ar ? "أسئلة، وإجاباتها." : "Questions, answered."}
          </h1>
          <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-bone/65">
            {ar
              ? "كل اللي محتاج تعرفه عن الشحن والاسترجاع والمقاسات والدفع في مكان واحد. ملقتش إجابتك؟ كلّمنا على واتساب وهنرد عليك في نفس اليوم."
              : "Everything you need on shipping, returns, sizing and payment in one place. Still missing something? Message us on WhatsApp and we'll reply the same day."}
          </p>
        </div>
      </section>

      <section className="section-bone pb-24 pt-14 md:pb-32">
        <div className="wrap">
          <div className="max-w-3xl">
            <Accordion items={faq} />
          </div>

          <a
            href={socialLinks.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="link-line mt-10 inline-block text-ink/70"
          >
            {ar ? "كلّمنا على واتساب" : "Message us on WhatsApp"}
          </a>
        </div>
      </section>
    </>
  );
}
