"use client";

import { useLang } from "@/lib/i18n";
import { BRAND, WHATSAPP_URL } from "@/lib/data";
import { Accordion } from "../Accordion";

const FAQ = [
  {
    q: { en: "When will my order arrive?", ar: "متى يصل طلبي؟" },
    a: {
      en: `Orders placed before 2pm Sunday to Thursday are packed the same day; Friday and Saturday orders leave on Sunday morning. Delivery takes 2–4 working days across Egypt, with next-day express in Cairo and Giza available at checkout for ${BRAND.expressFee} EGP.`,
      ar: `الطلبات قبل 2 الظهر من الأحد للخميس بتتجهّز في نفس اليوم، وطلبات الجمعة والسبت بتطلع صباح الأحد. التوصيل يستغرق ٢–٤ أيام عمل في جميع أنحاء مصر، والتوصيل السريع في اليوم التالي متاح في القاهرة والجيزة من صفحة إتمام الشراء بـ${BRAND.expressFee} ج.م.`,
    },
  },
  {
    q: { en: "How do I pick the right size?", ar: "أختار المقاس إزاي؟" },
    a: {
      en: "Every product page has a size guide with measurements in centimetres. Between sizes? Go up for outerwear, down for knits. Still unsure — WhatsApp us with your height and weight and we'll help.",
      ar: "تتضمن صفحة كل منتج دليل مقاسات بالسنتيمتر. بين مقاسين؟ اختر الأكبر للطبقات الخارجية والأصغر للتريكو. وإذا لم تزل حائرًا، راسلنا على واتساب بطولك ووزنك وسنساعدك.",
    },
  },
  {
    q: { en: "Can I return or exchange?", ar: "هل يمكنني الإرجاع أو الاستبدال؟" },
    a: {
      en: "Yes — 14 days from delivery, unworn with the tags attached. Your first exchange is free (additional exchanges are 60 EGP); refunds are sent within 7 days of us receiving the piece, at the latest.",
      ar: "نعم — خلال ١٤ يومًا من الاستلام، بشرط عدم الاستخدام وبقاء الملصقات عليها. أول استبدال مجاني (والاستبدالات اللي بعد كده بـ٦٠ ج.م)؛ وردّ المبلغ بيتم خلال ٧ أيام كحد أقصى من استلامنا القطعة.",
    },
  },
  {
    q: { en: "How can I pay?", ar: "كيف يمكنني الدفع؟" },
    a: {
      en: "Card, mobile wallet, or cash on delivery. Online payments are encrypted end-to-end and we never store your card details. Cash on delivery adds a 25 EGP handling fee.",
      ar: "بطاقة، أو محفظة إلكترونية، أو الدفع عند الاستلام. المدفوعات الإلكترونية مشفّرة بالكامل ولا نحفظ بيانات بطاقتك. ويضيف الدفع عند الاستلام رسومًا بقيمة ٢٥ ج.م.",
    },
  },
  {
    q: { en: "Do you ship outside Egypt?", ar: "هل تشحنون خارج مصر؟" },
    a: {
      en: "Not yet. Drop 001 ships inside Egypt only. The GCC is next — join the list and you'll hear first.",
      ar: "ليس بعد. تشكيلة ٠٠١ تُشحن داخل مصر فقط. الخطوة التالية هي دول الخليج — انضم إلى القائمة لتكون أول من يعلم.",
    },
  },
  {
    q: { en: "Can I change the size?", ar: "هل يمكنني تغيير المقاس؟" },
    a: {
      en: "Yes — message us on WhatsApp within 14 days and we will exchange unworn pieces for another size. Your first exchange is free; additional exchanges are 60 EGP.",
      ar: "نعم — راسلنا على واتساب خلال ١٤ يومًا وهنبدّل القطع غير المستخدمة بمقاس تاني. أول استبدال مجاني، والاستبدالات اللي بعد كده بـ٦٠ ج.م.",
    },
  },
  {
    q: { en: "Can I change my address after ordering?", ar: "هل يمكنني تعديل العنوان بعد الطلب؟" },
    a: {
      en: "Yes — message us on WhatsApp as soon as possible after ordering and we will update the address before dispatch at no cost.",
      ar: "نعم — راسلنا على واتساب فور إتمام الطلب وسنحدّث العنوان قبل الشحن دون أي رسوم.",
    },
  },
  {
    q: { en: "Are there extra fees for cash on delivery?", ar: "هل توجد رسوم إضافية للدفع عند الاستلام؟" },
    a: {
      en: "Cash on delivery adds a 25 EGP handling fee, shown clearly at checkout before you confirm.",
      ar: "يضيف الدفع عند الاستلام رسوم تحصيل بقيمة ٢٥ ج.م، وتظهر بوضوح عند إتمام الشراء قبل التأكيد.",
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
                ? "لم تجد ما تبحث عنه؟ راسلنا على واتساب وسنرد في اليوم نفسه."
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
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-[10px] tracking-[0.14em] text-ink/65 uppercase">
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
