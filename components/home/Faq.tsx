"use client";

import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";
import { socialLinks, BRAND } from "@/lib/data";
import { Accordion } from "../Accordion";

export function buildFaq(fees: { shippingFlat: number; codFee: number; expressFee: number }) {
  const arNum = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  return [
  {
    q: { en: "When will my order arrive?", ar: "طلبك بيوصل إمتى؟" },
    a: {
      en: `Orders placed before 2pm Sunday to Thursday are packed the same day; Friday and Saturday orders leave on Sunday morning. Delivery takes 2–4 working days across Egypt, with next-day express in Cairo and Giza available at checkout for ${fees.expressFee} EGP.`,
      ar: `الطلبات قبل ٢ الظهر من الأحد للخميس بتتجهّز في نفس اليوم، وطلبات الجمعة والسبت بتطلع صباح الأحد. التوصيل بياخد ٢–٤ أيام عمل لكل محافظات مصر، والتوصيل السريع بيوصلك تاني يوم في القاهرة والجيزة بـ${fees.expressFee} ج.م من صفحة الدفع.`,
    },
  },
  {
    q: { en: "How do I pick the right size?", ar: "أختار مقاسي إزاي؟" },
    a: {
      en: "Every product page has a size guide with measurements in centimetres. Between sizes? Go up for outerwear, down for knits. Still unsure — WhatsApp us with your height and weight and we'll help.",
      ar: "كل صفحة منتج فيها دليل مقاسات بالسنتيمتر. بين مقاسين؟ خد الأكبر للطبقات الخارجية والأصغر للتريكو. ولو لسه محتار، ابعتلنا طولك ووزنك على واتساب وهنساعدك.",
    },
  },
  {
    q: { en: "Can I return or exchange?", ar: "ينفع أرجّع أو أستبدل؟" },
    a: {
      en: `Yes — 14 days from delivery, unworn with the tags attached. Your first exchange is free (additional exchanges are ${fees.shippingFlat} EGP); refunds are sent within 7 days of us receiving the piece, at the latest.`,
      ar: `أيوه — خلال ١٤ يوم من الاستلام، بشرط عدم الاستخدام وبقاء الملصقات. أول استبدال مجاني (واللي بعده بـ${arNum(fees.shippingFlat)} ج.م)، وردّ المبلغ بيتم خلال ٧ أيام كحد أقصى من استلامنا القطعة.`,
    },
  },
  {
    q: { en: "How can I pay?", ar: "كيف يمكنني الدفع؟" },
    a: {
      en: `Card, mobile wallet, or cash on delivery. Online payments are encrypted end-to-end and we never store your card details. Cash on delivery adds a ${fees.codFee} EGP handling fee.`,
      ar: `كارت، أو محفظة إلكترونية، أو كاش عند الاستلام. المدفوعات الإلكترونية مشفّرة بالكامل وإحنا مش بنحفظ بيانات كارتك. والدفع عند الاستلام بيضيف ${arNum(fees.codFee)} ج.م رسوم تحصيل.`,
    },
  },
  {
    q: { en: "Do you ship outside Egypt?", ar: "بتشحنوا بره مصر؟" },
    a: {
      en: "Not yet. Drop 001 ships inside Egypt only. The GCC is next — join the list and you'll hear first.",
      ar: "لسه. تشكيلة ٠٠١ بتتشحن داخل مصر بس. الخطوة الجاية دول الخليج — انضم للقائمة وتبقى أول واحد يعرف.",
    },
  },
  {
    q: { en: "Can I change the size?", ar: "ينفع أغيّر المقاس؟" },
    a: {
      en: `Yes — message us on WhatsApp within 14 days and we will exchange unworn pieces for another size. Your first exchange is free; additional exchanges are ${fees.shippingFlat} EGP.`,
      ar: `أيوه — كلّمنا على واتساب خلال ١٤ يوم وهنبدّل القطع غير المستخدمة بمقاس تاني. أول استبدال مجاني، واللي بعده بـ${arNum(fees.shippingFlat)} ج.م.`,
    },
  },
  {
    q: { en: "Can I change my address after ordering?", ar: "ينفع أعدّل العنوان بعد الطلب؟" },
    a: {
      en: "Yes — message us on WhatsApp as soon as possible after ordering and we will update the address before dispatch at no cost.",
      ar: "أيوه — كلّمنا على واتساب أول ما تطلب وهنعدّل العنوان قبل الشحن من غير أي رسوم.",
    },
  },
  {
    q: { en: "Are there extra fees for cash on delivery?", ar: "الدفع عند الاستلام عليه رسوم زيادة؟" },
    a: {
      en: `Cash on delivery adds a ${fees.codFee} EGP handling fee, shown clearly at checkout before you confirm.`,
      ar: `الدفع عند الاستلام بيضيف ${arNum(fees.codFee)} ج.م رسوم تحصيل، وبتظهر واضحة في صفحة الدفع قبل ما تأكد.`,
    },
  },
  ];
}

export function Faq() {
  const { t, bi, lang } = useLang();
  const { settings } = useCatalogMeta();
  const FAQ =
    settings?.faq && settings.faq.length
      ? settings.faq
      : buildFaq({
          shippingFlat: settings?.shippingFlat ?? BRAND.shippingFlat,
          codFee: settings?.codFee ?? BRAND.codFee,
          expressFee: settings?.expressFee ?? BRAND.expressFee,
        });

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
                ? "ملقتش اللي بتدور عليه؟ كلّمنا على واتساب وهنرد عليك في نفس اليوم."
                : "Can't find what you're looking for? Message us on WhatsApp and we'll reply the same day."}
            </p>
            <a
              href={socialLinks.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="link-line mt-6 inline-block text-ink/70"
            >
              {t("footer.whatsapp")}
            </a>
          </div>

          <div className="lg:col-span-8">
            <Accordion items={FAQ} />
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-[10px] tracking-[0.14em] text-ink/65 uppercase">
              <span>{bi({ en: "Secure payments", ar: "دفع آمن" })}</span>
              <span className="h-1 w-1 rounded-full bg-ink/25" />
              <span>{bi({ en: "14-day exchanges", ar: "استبدال خلال ١٤ يوم" })}</span>
              <span className="h-1 w-1 rounded-full bg-ink/25" />
              <span>{bi({ en: "Made in Egypt", ar: "مصنوع في مصر" })}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
