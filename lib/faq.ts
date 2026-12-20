export type FaqItem = { q: { en: string; ar: string }; a: { en: string; ar: string } };

export function buildFaq(
  fees: {
    shippingFlat: number;
    codFee: number;
    exchangeFee: number;
    freeShippingThreshold?: number;
    shippingFrom?: number;
    shippingTo?: number;
  },
  online = false,
  manualWallet = false
): FaqItem[] {
  const arNum = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  let payExtra: { en: string; ar: string };
  if (online) {
    payExtra = {
      en: " You can also pay by mobile wallet (Vodafone Cash, Orange Cash, Etisalat Cash or WE Pay) from the checkout page.",
      ar: " وتقدر كمان تدفع بالمحفظة الإلكترونية (فودافون كاش، أورنج كاش، اتصالات كاش، أو WE Pay) من صفحة الدفع.",
    };
  } else if (manualWallet) {
    payExtra = {
      en: " You can also pay by transferring the total to our Etisalat Cash wallet from the checkout page — send the transfer screenshot on WhatsApp with your order number, and the order is confirmed once we verify the transfer.",
      ar: " وتقدر كمان تحوّل إجمالي طلبك على محفظة اتصالات كاش من صفحة الدفع — ابعت صورة التحويل على واتساب مع رقم الأوردر، والطلب بيتأكد بعد ما نراجع التحويل.",
    };
  } else {
    payExtra = { en: "", ar: "" };
  }
  return [
  {
    q: { en: "When will my order arrive?", ar: "طلبك بيوصل إمتى؟" },
    a: {
      en: "Delivery takes 3–5 working days across Egypt, and 1–3 working days in Cairo and Giza. Some remote areas may take a day or two extra. We start preparing your order on the first working day after you confirm it.",
      ar: "التوصيل بياخد ٣–٥ أيام عمل لكل محافظات مصر، والقاهرة والجيزة ١–٣ أيام عمل. بعض المناطق البعيدة ممكن تاخد يوم أو يومين زيادة. وبنبدأ نجهّز طلبك أول يوم عمل بعد ما تأكده.",
    },
  },
  {
    q: { en: "How much is shipping?", ar: "الشحن بكام؟" },
    a: {
      en:
        fees.shippingFrom && fees.shippingTo
          ? `Shipping is ${fees.shippingFrom}–${fees.shippingTo} EGP depending on your governorate${fees.freeShippingThreshold ? `, and free on orders over ${fees.freeShippingThreshold} EGP` : ""}. The exact fee shows at checkout before you confirm.`
          : `Shipping is ${fees.shippingFlat} EGP anywhere in Egypt${fees.freeShippingThreshold ? ` — and free on orders over ${fees.freeShippingThreshold} EGP` : ""}.`,
      ar:
        fees.shippingFrom && fees.shippingTo
          ? `الشحن من ${arNum(fees.shippingFrom)} لـ ${arNum(fees.shippingTo)} ج.م حسب محافظتك${fees.freeShippingThreshold ? `، ومجاني لطلبات فوق ${arNum(fees.freeShippingThreshold)} ج.م` : ""}. السعر النهائي بيظهر في صفحة الدفع قبل ما تأكد.`
          : `الشحن ${arNum(fees.shippingFlat)} ج.م لأي محافظة في مصر${fees.freeShippingThreshold ? ` — ومجاني لطلبات فوق ${arNum(fees.freeShippingThreshold)} ج.م` : ""}.`,
    },
  },
  {
    q: { en: "How do I pick the right size?", ar: "أختار مقاسي إزاي؟" },
    a: {
      en: "Our size guide lists garment measurements in centimetres for tops and bottoms, and every product page links to it. Between sizes? Go up for outerwear, down for knits. Still unsure — WhatsApp us with your height and weight and we'll help.",
      ar: "فيه جدول مقاسات بالسنتيمتر للقطع العلوية والسفلية، وكل صفحة منتج فيها لينك للدليل. بين مقاسين؟ خد الأكبر في الملابس الخارجية والأصغر للتريكو. ولو لسه محتار، ابعتلنا طولك ووزنك على واتساب وهنساعدك.",
    },
  },
  {
    q: { en: "Can I return or exchange?", ar: "ينفع أرجّع أو أستبدل؟" },
    a: {
      en: `Yes — 14 days from delivery, unworn with the tags attached. Your first exchange is free; later exchanges are ${fees.exchangeFee} EGP. Returning for a refund deducts the ${fees.shippingFlat} EGP return-shipping fee from the refund — faulty pieces are on us. Refunds are sent within 14 days of us receiving the piece, at the latest.`,
      ar: `أيوه — خلال ١٤ يوم من الاستلام، بشرط عدم الاستخدام وبقاء الملصقات. أول استبدال مجاني، والاستبدالات اللي بعده بـ${arNum(fees.exchangeFee)} ج.م. ولو هترجع مقابل استرداد الفلوس، شحن الإرجاع (${arNum(fees.shippingFlat)} ج.م) بيتخصم من المبلغ المسترد — والقطع المعيبة على نفقتنا. وردّ المبلغ بيتم خلال ١٤ يوم كحد أقصى من استلامنا القطعة.`,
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
      en: "Not yet — we ship inside Egypt only for now. Leave your email or WhatsApp number on the waitlist form at the bottom of the shop page and you'll hear first if that changes.",
      ar: "لسه — بنشحن داخل مصر بس دلوقتي. سيب إيميلك أو رقم واتساب في نموذج قائمة الانتظار تحت في صفحة المتجر، وتبقى أول واحد يعرف لو حصل تغيير.",
    },
  },
  {
    q: { en: "Can I change the size?", ar: "ينفع أغيّر المقاس؟" },
    a: {
      en: `Yes — message us on WhatsApp within 14 days and we will exchange unworn pieces for another size. Your first exchange is free; later exchanges are ${fees.exchangeFee} EGP.`,
      ar: `أيوه — كلّمنا على واتساب خلال ١٤ يوم وهنبدّل القطع غير المستخدمة بمقاس تاني. أول استبدال مجاني، واللي بعده بـ${arNum(fees.exchangeFee)} ج.م.`,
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
