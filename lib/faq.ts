export type FaqItem = { q: { en: string; ar: string }; a: { en: string; ar: string } };

export function buildFaq(
  fees: { shippingFlat: number; codFee: number; expressFee: number },
  online = false
): FaqItem[] {
  const arNum = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  const payExtra = online
    ? {
        en: " Card and mobile wallet payments are also available at checkout.",
        ar: " والدفع بالكارت والمحفظة متاح كمان في صفحة الدفع.",
      }
    : {
        en: " Card and wallet payments are coming soon.",
        ar: " والدفع بالكارت والمحفظة جاي قريب.",
      };
  return [
  {
    q: { en: "When will my order arrive?", ar: "طلبك بيوصل إمتى؟" },
    a: {
      en: `Orders placed before 2pm Sunday to Thursday are packed the same day; Friday and Saturday orders leave on Sunday morning. Delivery takes 2–4 working days across Egypt, with next-day express in Cairo and Giza available at checkout for ${fees.expressFee} EGP.`,
      ar: `الطلبات قبل ٢ الظهر من الأحد للخميس بتتجهّز في نفس اليوم، وطلبات الجمعة والسبت بتطلع صباح الأحد. التوصيل بياخد ٢–٤ أيام عمل لكل محافظات مصر، والتوصيل السريع بيوصلك تاني يوم في القاهرة والجيزة بـ${arNum(fees.expressFee)} ج.م من صفحة الدفع.`,
    },
  },
  {
    q: { en: "How do I pick the right size?", ar: "أختار مقاسي إزاي؟" },
    a: {
      en: "Every product page has a size guide with measurements in centimetres. Between sizes? Go up for outerwear, down for knits. Still unsure — WhatsApp us with your height and weight and we'll help.",
      ar: "كل صفحة منتج فيها دليل مقاسات بالسنتيمتر. بين مقاسين؟ خد الأكبر في الملابس الخارجية والأصغر للتريكو. ولو لسه محتار، ابعتلنا طولك ووزنك على واتساب وهنساعدك.",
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
    q: { en: "How can I pay?", ar: "أدفع إزاي؟" },
    a: {
      en: `Cash on delivery — pay the courier in cash when your order arrives, plus a ${fees.codFee} EGP handling fee shown at checkout.${payExtra.en}`,
      ar: `كاش عند الاستلام — تدفع للمندوب كاش لما طلبك يوصل، ورسوم التحصيل ${arNum(fees.codFee)} ج.م بتظهر في صفحة الدفع.${payExtra.ar}`,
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
