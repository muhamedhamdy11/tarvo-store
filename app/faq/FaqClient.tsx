"use client";

import { Accordion } from "@/components/Accordion";
import type { FaqItem } from "@/lib/faq";
import { useLang } from "@/lib/i18n";

export function FaqClient({
  faq,
  whatsappUrl,
}: {
  faq: FaqItem[];
  whatsappUrl: string;
}) {
  const { lang } = useLang();
  const ar = lang === "ar";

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
            href={whatsappUrl}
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
