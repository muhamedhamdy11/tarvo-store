"use client";

import { useLang } from "@/lib/i18n";
import { WHATSAPP_URL } from "@/lib/data";
import { Accordion } from "../Accordion";

const FAQ = [
  {
    q: { en: "When will my order arrive?", ar: "أوردرى هيوصل إمتى؟" },
    a: {
      en: "Orders are packed by hand within 24 hours and delivered in 2–4 working days across Egypt. Cairo and Giza can choose next-day express at checkout.",
      ar: "بنجهز الأوردر بإيدينا خلال ٢٤ ساعة، والتوصيل بياخد ٢–٤ أيام عمل لكل مصر. القاهرة والجيزة فيهم خيار توصيل سريع تاني يوم من صفحة الدفع.",
    },
  },
  {
    q: { en: "How do I pick the right size?", ar: "أختار المقاس إزاي؟" },
    a: {
      en: "Every product page has a size guide with measurements in centimetres. Between sizes? Go up for outerwear, down for knits. Still unsure — WhatsApp us with your height and weight and we'll help.",
      ar: "كل صفحة منتج فيها دليل مقاسات بالسنتيمتر. بين مقاسين؟ خد الأكبر للطبقات الخارجية والأصغر للتريكو. لو لسه محتار، ابعتهولنا على واتساب بطولك ووزنك وهنساعدك.",
    },
  },
  {
    q: { en: "Can I return or exchange?", ar: "ينفع أرجع أو أستبدل؟" },
    a: {
      en: "Yes — 14 days from delivery, unworn with the tags attached. Exchanges are free; refunds are processed within 5 working days of us receiving the piece.",
      ar: "أيوه — خلال ١٤ يوم من الاستلام، غير مستخدمة والتيجز موجودة. الاستبدال مجاني، والاسترجاع بيتم خلال ٥ أيام عمل من استلامنا القطعة.",
    },
  },
  {
    q: { en: "How can I pay?", ar: "الدفع إزاي؟" },
    a: {
      en: "Card, mobile wallet, or cash on delivery. Online payments are encrypted end-to-end and we never store your card details. Cash on delivery adds a 25 EGP handling fee.",
      ar: "كارت، محفظة موبايل، أو كاش عند الاستلام. الدفع الأونلاين مشفر بالكامل وإحنا مش بنحفظ بيانات كارتك. الدفع عند الاستلام بيضيف ٢٥ ج.م مصاريف.",
    },
  },
  {
    q: { en: "Do you ship outside Egypt?", ar: "بتشحنوا بره مصر؟" },
    a: {
      en: "Not yet. Drop 001 ships inside Egypt only. The GCC is next — join the list and you'll hear first.",
      ar: "لسه. دروب ٠٠١ بيشحن جوه مصر بس. الخليج هو الخطوة الجاية — انضم للقائمة وهتعرف الأول.",
    },
  },
];

export function Faq() {
  const { t, bi, lang } = useLang();

  return (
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
            <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-ink/55">
              {lang === "ar"
                ? "مش لاقي اللي بتدور عليه؟ كلّمنا على واتساب وهنرد عليك في نفس اليوم."
                : "Can't find what you're looking for? Message us on WhatsApp and we'll reply the same day."}
            </p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="link-line mt-6 inline-block text-ink/70"
            >
              {t("footer.whatsapp")}
            </a>
          </div>

          <div className="lg:col-span-8">
            <Accordion items={FAQ} />
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-[10px] tracking-[0.14em] text-ink/40 uppercase">
              <span>{bi({ en: "Secure payments", ar: "دفع آمن" })}</span>
              <span className="h-1 w-1 rounded-full bg-ink/25" />
              <span>{bi({ en: "14-day exchanges", ar: "استبدال ١٤ يوم" })}</span>
              <span className="h-1 w-1 rounded-full bg-ink/25" />
              <span>{bi({ en: "Made in Cairo", ar: "مصنوع في القاهرة" })}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
