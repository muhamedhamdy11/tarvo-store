import {
  BRAND,
  formatWhatsappDisplay,
  type Bi,
} from "./data";

const WHATSAPP_LABEL = formatWhatsappDisplay(
  process.env.NEXT_PUBLIC_WHATSAPP || BRAND.whatsapp
);

export type PolicySection = {
  id: string;
  title: Bi;
  body: Bi[];
  points?: Bi[];
};

export type PolicyStat = { value: Bi; label: Bi };

export type Policy = {
  slug: PolicySlug;
  label: Bi;
  title: Bi;
  intro: Bi;
  reading: Bi;
  stats?: PolicyStat[];
  sections: PolicySection[];
};

export type PolicySlug = "shipping" | "returns" | "privacy" | "terms";

const updated = { en: "December 2026", ar: "ديسمبر ٢٠٢٦" } as Bi;

export const POLICY_UPDATED = updated;

export type PolicyFees = { shippingFlat: number; codFee: number; expressFee: number };

const arNum = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);

export function buildPolicies(fees: PolicyFees): Policy[] {
  return [
  {
    slug: "shipping",
    label: { en: "Shipping", ar: "الشحن" },
    title: { en: "Shipping & delivery.", ar: "الشحن والتوصيل." },
    intro: {
      en: "Made in Cairo, delivered across Egypt. Orders before 2pm Sunday to Thursday leave the studio the same day; Friday and Saturday orders leave on Sunday morning.",
      ar: "مصنوع في القاهرة، ويصل إلى جميع أنحاء مصر. الطلبات قبل الثانية ظهرًا من الأحد إلى الخميس تغادر الاستوديو في اليوم نفسه، وطلبات الجمعة والسبت تغادر صباح الأحد.",
    },
    reading: { en: "4 min read", ar: "٤ دقائق قراءة" },
    stats: [
      {
        value: { en: "2–4", ar: "٢–٤" },
        label: { en: "working days · standard delivery", ar: "أيام عمل · التوصيل العادي" },
      },
      {
        value: { en: "Next day", ar: "اليوم التالي" },
        label: { en: "express · Cairo & Giza", ar: "توصيل سريع · القاهرة والجيزة" },
      },
      {
        value: { en: String(fees.shippingFlat), ar: arNum(fees.shippingFlat) },
        label: { en: "EGP · flat shipping", ar: "ج.م · شحن ثابت" },
      },
    ],
    sections: [
      {
        id: "where",
        title: { en: "Where we deliver", ar: "نطاق التوصيل" },
        body: [
          {
            en: "Drop 001 ships anywhere in Egypt. We do not ship internationally yet — if you are outside Egypt, join the list and we will tell you the moment we do.",
            ar: "تشكيلة ٠٠١ تُشحن إلى أي مكان في مصر. لا نشحن دوليًا بعد — إذا كنت خارج مصر، انضم إلى القائمة وسنعلمك فور بدء الشحن الدولي.",
          },
        ],
      },
      {
        id: "timing",
        title: { en: "How long it takes", ar: "مدة التوصيل" },
        body: [
          {
            en: "Orders placed before 2pm Sunday to Thursday are packed the same day. Orders placed on Friday or Saturday leave the studio on Sunday morning.",
            ar: "تُجهَّز الطلبات المُقدَّمة قبل الثانية ظهرًا من الأحد إلى الخميس في اليوم نفسه. وتُشحن طلبات الجمعة والسبت صباح الأحد.",
          },
          {
            en: "Standard delivery takes 2–4 working days across Egypt, and next working day in Cairo and Giza with express. Remote areas may take one or two extra days; we will always tell you if that happens.",
            ar: "التوصيل العادي يستغرق ٢–٤ أيام عمل في جميع أنحاء مصر، ويوم عمل واحد في القاهرة والجيزة مع التوصيل السريع. قد تستغرق المناطق البعيدة يومًا أو يومين إضافيين؛ وسنعلمك بذلك دائمًا.",
          },
        ],
        points: [
          {
            en: "Express is available for Cairo and Giza only.",
            ar: "التوصيل السريع متاح للقاهرة والجيزة فقط.",
          },
          {
            en: "Working days exclude Fridays, Saturdays and public holidays.",
            ar: "لا تشمل أيام العمل أيامَ الجمعة والسبت والإجازات الرسمية.",
          },
        ],
      },
      {
        id: "cost",
        title: { en: "What it costs", ar: "رسوم الشحن" },
        body: [
          {
            en: `Standard shipping is a flat ${fees.shippingFlat} EGP, shown exactly at checkout. Cash on delivery adds a ${fees.codFee} EGP handling fee.`,
            ar: `الشحن القياسي ثابت بقيمة ${fees.shippingFlat} ج.م، وبيظهر بالظبط عند إتمام الشراء. الدفع عند الاستلام بيضيف ${fees.codFee} ج.م رسوم تحصيل.`,
          },
          {
            en: "The exact amount is always shown at checkout before you pay. We do not add packaging or hidden fees.",
            ar: "يظهر المبلغ الدقيق دائمًا عند إتمام الشراء قبل الدفع. لا نضيف رسوم تغليف أو رسومًا خفية.",
          },
          {
            en: `Express delivery in Cairo and Giza is ${fees.expressFee} EGP.`,
            ar: `التوصيل السريع في القاهرة والجيزة بـ${fees.expressFee} ج.م.`,
          },
        ],
      },
      {
        id: "tracking",
        title: { en: "Tracking your order", ar: "تتبّع طلبك" },
        body: [
          {
            en: "When the courier collects your parcel, we email you a tracking link and every step is on the order tracking page. The courier will also call you before arriving.",
            ar: "عند استلام المندوب للشحنة، هنبعتلك رابط تتبع على الإيميل، وتقدر كمان تتابع كل خطوة من صفحة تتبع الطلب. والمندوب هيتصل بيك قبل الوصول.",
          },
        ],
      },
      {
        id: "missed",
        title: { en: "If you miss the courier", ar: "إذا فاتك موعد المندوب" },
        body: [
          {
            en: "The courier will try twice. If both attempts fail, the parcel comes back to the studio. We can send it again for the standard shipping fee.",
            ar: "سيحاول المندوب مرتين. وإذا فشلت المحاولتان، ستعود الشحنة إلى الاستوديو. ويمكننا إعادة شحنها برسوم الشحن العادية.",
          },
          {
            en: "Need to change your address or phone number? Message us on WhatsApp before dispatch and we will update it at no cost.",
            ar: "تحتاج تغيّر العنوان أو رقم الموبايل؟ كلّمنا على واتساب قبل الشحن وهنحدّثهم من غير رسوم.",
          },
        ],
      },
      {
        id: "delays",
        title: { en: "Delays and the unexpected", ar: "التأخير والظروف الطارئة" },
        body: [
          {
            en: "Weather, public holidays and courier backlogs can occasionally add a day. If something is delayed, we will contact you with a real update — not an automated apology.",
            ar: "قد تضيف الظروف الجوية والإجازات الرسمية والازدحام لدى شركات الشحن يومًا إضافيًا أحيانًا. وإذا تأخر طلبك، سنتواصل معك بتحديث حقيقي — لا باعتذار آلي.",
          },
        ],
      },
    ],
  },
  {
    slug: "returns",
    label: { en: "Returns", ar: "الاسترجاع" },
    title: { en: "Returns & exchanges.", ar: "الاسترجاع والاستبدال." },
    intro: {
      en: "Clothes should fit the life you actually live. If a piece is not right, send it back within 14 days — unworn, with its tags.",
      ar: "اللبس لازم يناسب حياتك الحقيقية. ولو قطعة مش مناسبة، رجّعها خلال ١٤ يوم — غير مستخدمة وبملصقاتها الأصلية.",
    },
    reading: { en: "5 min read", ar: "٥ دقائق قراءة" },
    stats: [
      {
        value: { en: "14", ar: "١٤" },
        label: { en: "days to decide", ar: "يوم للقرار" },
      },
      {
        value: { en: "1st", ar: "الأول" },
        label: { en: "exchange is free", ar: "استبدال مجاني" },
      },
      {
        value: { en: "7", ar: "٧" },
        label: { en: "days max for refunds", ar: "أيام كحد أقصى لاسترداد المبلغ" },
      },
    ],
    sections: [
      {
        id: "window",
        title: { en: "The 14-day window", ar: "مهلة الأربعة عشر يومًا" },
        body: [
          {
            en: "You have 14 days from the day your order is delivered to tell us you want to return or exchange a piece.",
            ar: "عندك ١٤ يوم من يوم ما طلبك يوصلك تقولنا إنك عايز ترجّع قطعة أو تستبدلها.",
          },
          {
            en: "To be accepted, pieces must be unworn, unwashed and unaltered, with the original tags attached and in their original packaging. Trying something on indoors is exactly what we want you to do.",
            ar: "عشان نقبل الإرجاع، لازم القطع تكون غير مستخدمة وغير مغسولة وغير معدّلة، وبملصقاتها الأصلية وفي تغليفها الأصلي. وجرّبها في بيتك براحتك — ده بالظبط اللي بنتمناه.",
          },
        ],
      },
      {
        id: "how",
        title: { en: "How to start a return", ar: "كيفية بدء الإرجاع" },
        body: [
          {
            en: "Message us on WhatsApp with your order number and the piece you want to return. We will arrange a courier pickup and send you a label.",
            ar: "كلّمنا على واتساب برقم الطلب والقطعة اللي عايز ترجّعها. هنرتّب استلام من المندوب ونبعتلك بوليصة الشحن.",
          },
        ],
        points: [
          {
            en: `Returning for a refund deducts the return shipping fee below; exchanging for another size follows the exchange rule — your first exchange is free.`,
            ar: `الإرجاع مقابل استرداد الفلوس بيتخصم منه شحن الإرجاع؛ أما الاستبدال بمقاس تاني فبيمشي على قاعدة الاستبدال — أول استبدال مجاني.`,
          },
          {
            en: `Return shipping is ${fees.shippingFlat} EGP, deducted from the refund.`,
            ar: `رسوم شحن الإرجاع ${arNum(fees.shippingFlat)} ج.م، وتُخصم من المبلغ المسترد.`,
          },
          {
            en: `Your first exchange is free. Subsequent exchanges are ${fees.shippingFlat} EGP.`,
            ar: `الاستبدال الأول مجاني. تكلفة الاستبدالات التالية ${arNum(fees.shippingFlat)} ج.م.`,
          },
          {
            en: "Faulty pieces are always our cost — return shipping and replacement.",
            ar: "القطع المعيبة على نفقتنا دائمًا — الشحن والاستبدال.",
          },
        ],
      },
      {
        id: "refunds",
        title: { en: "Refunds", ar: "استرداد المبلغ" },
        body: [
          {
            en: "Once the piece reaches the studio and passes a quick inspection, we refund within 7 days at the latest. As orders are currently cash on delivery, refunds are sent by bank transfer or wallet — we will ask which you prefer. (When card payments launch, card orders will be refunded to the original card.)",
            ar: "بعد ما القطعة توصل الاستوديو وتعدي فحص سريع، بنرجّع المبلغ خلال ٧ أيام كحد أقصى. ولأن الطلبات حاليًا الدفع عند الاستلام، الاسترداد بيتم بتحويل بنكي أو محفظة — وهنسألك تحب أنهو. (ولما الدفع بالكارت يتشغّل، استرداد طلبات الكارت هيرجع على الكارت نفسه.)",
          },
        ],
      },
      {
        id: "exceptions",
        title: { en: "What cannot be returned", ar: "ما لا يمكن إرجاعه" },
        body: [
          {
            en: "For hygiene and fairness, final-sale pieces and anything worn, washed, altered or missing its tags cannot be returned. If a piece was marked final sale, it will say so on the product page and at checkout.",
            ar: "لأسباب تتعلق بالنظافة والعدالة، لا يمكن إرجاع القطع الخاضعة للتخفيض النهائي أو أي قطعة مُرتداة أو مغسولة أو معدّلة أو فقدت ملصقاتها. وإذا كُتب على قطعة «بيع نهائي»، فسيظهر ذلك في صفحة المنتج وعند إتمام الشراء.",
          },
        ],
      },
      {
        id: "faulty",
        title: { en: "If something is wrong", ar: "إذا وصلتك قطعة تالفة" },
        body: [
          {
            en: "If a piece arrives damaged, faulty or not what you ordered, message us within 48 hours with a photo. We will repair, replace or refund it — your choice — and cover every shipping cost.",
            ar: "لو وصلت قطعة تالفة أو فيها عيب أو مش زي ما طلبتها، كلّمنا خلال ٤٨ ساعة وابعت صورة. هنصلّحها أو نستبدلها أو نرجّعلك المبلغ — على حسب اختيارك — وكل مصاريف الشحن علينا.",
          },
        ],
      },
      {
        id: "help",
        title: { en: "Not sure about a size?", ar: "غير متأكد من المقاس؟" },
        body: [
          {
            en: "Send us your height, usual size and how you like things to fit. We will tell you honestly which size to take — it is cheaper for everyone than a return.",
            ar: "ابعتلنا طولك ومقاسك المعتاد وبتحب القطعة تبقى عليك ازاي. هنقولك بصراحة المقاس المناسب ليك — ده أرخص للكل من الإرجاع.",
          },
        ],
      },
    ],
  },
  {
    slug: "privacy",
    label: { en: "Privacy", ar: "الخصوصية" },
    title: { en: "Privacy & cookies.", ar: "الخصوصية وملفات التعريف." },
    intro: {
      en: "We collect the minimum we need to take your order, deliver it and improve the shop. We do not sell your data. Ever.",
      ar: "نجمع الحد الأدنى اللازم لاستلام طلبك وتوصيله وتحسين المتجر. لا نبيع بياناتك أبدًا.",
    },
    reading: { en: "6 min read", ar: "٦ دقائق قراءة" },
    sections: [
      {
        id: "who",
        title: { en: "Who is responsible", ar: "الجهة المسؤولة" },
        body: [
          {
            en: `TARVO is an independent label based in Cairo, Egypt. For anything in this policy, message us on WhatsApp at ${WHATSAPP_LABEL} and a person — not a bot — will reply.`,
            ar: `تارفو علامة مستقلة مقرّها القاهرة، مصر. لأي سؤال عن السياسة دي، كلّمنا على واتساب على ${WHATSAPP_LABEL} وهيرد عليك حد من الفريق — مش روبوت.`,
          },
        ],
      },
      {
        id: "collect",
        title: { en: "What we collect", ar: "ما نجمعه" },
        body: [
          {
            en: "When you order, we collect your name, email, phone number, delivery address and order details. When you join the list, we collect your email and language preference.",
            ar: "عند الطلب، نجمع اسمك وبريدك الإلكتروني ورقم هاتفك وعنوان التوصيل وتفاصيل الطلب. وعند الانضمام إلى القائمة، نجمع بريدك الإلكتروني وتفضيل لغة الموقع.",
          },
        ],
        points: [
          {
            en: "We never store full card numbers — payments are handled by our payment provider.",
            ar: "لا نخزّن أرقام البطاقات كاملة أبدًا — تتم معالجة المدفوعات لدى مزوّد الدفع.",
          },
          {
            en: "Technical data (browser, device, approximate location) is used only in aggregate.",
            ar: "تُستخدم البيانات التقنية (المتصفح والجهاز والموقع التقريبي) لأغراض إحصائية عامة فقط.",
          },
        ],
      },
      {
        id: "why",
        title: { en: "Why we use it", ar: "لماذا نستخدمها" },
        body: [
          {
            en: "To confirm and deliver your order, answer your messages, handle returns, prevent fraud, and — only with your permission — understand how the shop is used so we can make it better.",
            ar: "لتأكيد طلبك وتوصيله، والرد على رسائلك، ومعالجة الإرجاع، ومنع الاحتيال، وبموافقتك فقط — فهم كيفية استخدام المتجر لتحسينه.",
          },
        ],
      },
      {
        id: "cookies",
        title: { en: "Cookies & analytics", ar: "الكوكيز والتحليلات" },
        body: [
          {
            en: "Essential cookies keep your bag, remember your language and store your cookie choice. They are always on because the shop cannot work without them.",
            ar: "تحفظ ملفات تعريف الارتباط الضرورية سلة التسوق وتتذكر لغتك وخيار ملفات تعريف الارتباط. وهي مفعّلة دائمًا لأن المتجر لا يعمل من دونها.",
          },
          {
            en: "With your permission, we use Google Analytics and Meta Pixel to see which pieces and pages people use. They are never loaded before you accept, and you can change your choice at any time from “Cookie settings” in the footer.",
            ar: "بموافقتك، بنستخدم Google Analytics وMeta Pixel عشان نعرف أنهي قطع وصفحات بتتستخدم أكتر. ومبتشتغلش قبل موافقتك، وتقدر تغيّر اختيارك في أي وقت من «إعدادات الكوكيز» تحت في الفوتر.",
          },
        ],
        points: [
          {
            en: "No advertising cookies are set unless you accept all.",
            ar: "لا تُوضع ملفات تعريف ارتباط إعلانية إلا عند اختيار «الكل».",
          },
          {
            en: "Analytics data is kept for up to 14 months.",
            ar: "تُحفظ بيانات التحليلات لمدة تصل إلى ١٤ شهرًا.",
          },
        ],
      },
      {
        id: "sharing",
        title: { en: "Who we share it with", ar: "مع من نشاركها" },
        body: [
          {
            en: "Only the people who help us run the shop: the courier delivering your parcel, the payment provider processing your payment, our email provider, and our analytics providers if you agree. They may only use the data to do that job.",
            ar: "فقط مع من يساعدوننا في تشغيل المتجر: مندوب التوصيل، مزوّد الدفع، مزوّد البريد الإلكتروني، ومزوّدو التحليلات عند موافقتك. ولا يجوز لهم استخدام البيانات إلا لأداء مهامهم.",
          },
        ],
      },
      {
        id: "rights",
        title: { en: "Your rights", ar: "حقوقك" },
        body: [
          {
            en: "You can ask to see, correct or delete your personal data, withdraw consent for analytics, or object to a specific use. Write to us and we will respond within 30 days.",
            ar: "تقدر تطلب تشوف بياناتك الشخصية أو تصحّحها أو تمسحها، أو تسحب موافقتك على التحليلات، أو تعترض على استخدام معين. كلّمنا وهنرد عليك خلال ٣٠ يوم.",
          },
          {
            en: "You also have the right to complain to the Egyptian Personal Data Protection Centre under Law 151 of 2020.",
            ar: "ولك كمان الحق تشتكي لمركز حماية البيانات الشخصية المصري حسب القانون رقم ١٥١ لسنة ٢٠٢٠.",
          },
        ],
      },
      {
        id: "retention",
        title: { en: "How long we keep it", ar: "مدة الاحتفاظ" },
        body: [
          {
            en: "Order records are kept for seven years because Egyptian accounting law requires it. Marketing emails are kept until you unsubscribe. Analytics data is kept for up to 14 months.",
            ar: "تُحفظ سجلات الطلبات لمدة سبع سنوات لأن قانون المحاسبة المصري يتطلب ذلك. وتُحفظ رسائل التسويق حتى إلغاء الاشتراك. وتُحفظ بيانات التحليلات لمدة تصل إلى ١٤ شهرًا.",
          },
        ],
      },
      {
        id: "security",
        title: { en: "Security", ar: "الأمان" },
        body: [
          {
            en: "The shop runs over HTTPS. Access to order data is limited to the people who need it, and payment data never touches our servers in full.",
            ar: "يعمل المتجر عبر HTTPS. ويقتصر الوصول إلى بيانات الطلبات على من يحتاجونها، ولا تصل بيانات الدفع إلى خوادمنا كاملة أبدًا.",
          },
        ],
      },
      {
        id: "contact",
        title: { en: "Changes & contact", ar: "التغييرات والتواصل" },
        body: [
          {
            en: `If this policy changes, we will update the date at the top and — for anything significant — tell you by email. Questions? Message us on WhatsApp at ${WHATSAPP_LABEL}.`,
            ar: `إذا تغيّرت هذه السياسة، سنحدّث التاريخ في الأعلى — وفي حال أي تغيير جوهري، سنعلمك بالبريد الإلكتروني. للأسئلة كلّمنا على واتساب على ${WHATSAPP_LABEL}.`,
          },
        ],
      },
    ],
  },
  {
    slug: "terms",
    label: { en: "Terms", ar: "الشروط" },
    title: { en: "Terms of sale.", ar: "شروط البيع." },
    intro: {
      en: "The short version: order honestly, pay the price you see, and we will make and deliver the piece with care. Here is the longer version.",
      ar: "النسخة المختصرة: اطلب براحتك، وادفع السعر اللي شايفه، وإحنا نجهّز القطعة ونوصّلها بعناية. وإليك النسخة الكاملة.",
    },
    reading: { en: "6 min read", ar: "٦ دقائق قراءة" },
    sections: [
      {
        id: "about",
        title: { en: "About these terms", ar: "نطاق هذه الشروط" },
        body: [
          {
            en: "These terms apply when you order from TARVO. By placing an order you accept them, along with our shipping, returns and privacy policies.",
            ar: "الشروط دي بتنطبق لما تطلب من تارفو. ولما تأكد الطلب إنت كده موافق عليها، مع سياسات الشحن والاسترجاع والخصوصية.",
          },
        ],
      },
      {
        id: "orders",
        title: { en: "Orders & acceptance", ar: "الطلبات وقبولها" },
        body: [
          {
            en: "An order is an offer to buy. We accept it when we send your confirmation email. Until then, we may decline an order — for example if a piece sells out, if the price was clearly wrong, or if we suspect fraud.",
            ar: "الطلب هو عرض للشراء. ونقبله عند إرسال بريد التأكيد. وحتى ذلك الحين، يجوز لنا رفض أي طلب — على سبيل المثال إذا نفدت قطعة، أو كان السعر خاطئًا بوضوح، أو اشتبهنا في احتيال.",
          },
          {
            en: "If we decline after payment, we refund you in full.",
            ar: "إذا رفضنا طلبًا بعد الدفع، سنعيد المبلغ كاملًا.",
          },
        ],
      },
      {
        id: "prices",
        title: { en: "Prices & payment", ar: "الأسعار والدفع" },
        body: [
          {
            en: "All prices are in Egyptian pounds and include any applicable taxes. Shipping and cash-on-delivery fees are shown separately at checkout before you pay.",
            ar: "جميع الأسعار بالجنيه المصري وتشمل أي ضرائب مطبقة. وتظهر رسوم الشحن والدفع عند الاستلام منفصلة عند إتمام الشراء قبل الدفع.",
          },
          {
            en: "We may change prices, but never after you have placed an order. Payment is taken by our payment provider; we do not store your full card details.",
            ar: "يجوز لنا تغيير الأسعار، لكن لا نفعل ذلك بعد إتمام طلبك. تتم المدفوعات بواسطة مزوّد الدفع؛ ولا نخزّن تفاصيل بطاقتك كاملة.",
          },
        ],
      },
      {
        id: "promotions",
        title: { en: "Promotions & sets", ar: "العروض والأطقم" },
        body: [
          {
            en: "Promo codes apply to the pieces in your bag, one code per order, and cannot be combined unless we say so. A set discount applies when the qualifying pieces are in the same order. We may end a promotion at any time, but not retroactively.",
            ar: "تنطبق أكواد الخصم على القطع في سلة التسوق، بكود واحد لكل طلب، ولا يمكن جمعها إلا إذا أشرنا إلى ذلك. وينطبق خصم الطقم عند وجود القطع المؤهلة في الطلب نفسه. ويمكننا إنهاء أي عرض في أي وقت، لكن دون أثر رجعي.",
          },
        ],
      },
      {
        id: "product",
        title: { en: "Product information", ar: "معلومات المنتج" },
        body: [
          {
            en: "We describe every piece as accurately as we can. Natural fibres and hand-finished details vary slightly — that is part of the material, not a defect. Screens render colour differently; if a colour matters, ask us for a photo in daylight.",
            ar: "نصف كل قطعة بأكبر قدر ممكن من الدقة. وتختلف الألياف الطبيعية والتفاصيل اليدوية قليلًا — وهذا جزء من طبيعة الخامة وليس عيبًا. وتختلف الشاشات في عرض الألوان؛ فإذا كان اللون مهمًا لك، اطلب منا صورة في ضوء النهار.",
          },
        ],
      },
      {
        id: "ip",
        title: { en: "Our designs & words", ar: "تصميماتنا وكلامنا" },
        body: [
          {
            en: "The TARVO name, the T mark, our product designs, photography and copy belong to us. Please do not reproduce them commercially without written permission.",
            ar: "اسم تارفو وعلامة T وتصميمات منتجاتنا وصورنا ونصوصنا ملك لنا. من فضلك ما تعيدش إنتاجها تجاريًا من غير إذن مكتوب مننا.",
          },
        ],
      },
      {
        id: "liability",
        title: { en: "Liability", ar: "المسؤولية" },
        body: [
          {
            en: "Nothing in these terms limits your rights under Egyptian consumer law. Beyond those rights, we are not liable for indirect losses such as lost time or opportunity.",
            ar: "لا حاجة في الشروط دي بتقلّل من حقوقك بموجب قانون حماية المستهلك المصري. وبخلاف الحقوق دي، مش بنتحمل مسؤولية الخسائر غير المباشرة زي ضياع الوقت أو الفرص.",
          },
        ],
      },
      {
        id: "law",
        title: { en: "Governing law", ar: "القانون الحاكم" },
        body: [
          {
            en: "These terms are governed by the laws of the Arab Republic of Egypt, and the courts of Cairo have jurisdiction. If something goes wrong, talk to us first — almost everything is easier over a message.",
            ar: "الشروط دي بتخضع لقوانين جمهورية مصر العربية، ومحاكم القاهرة هي المختصة بأي نزاع. ولو حصلت أي مشكلة، كلّمنا الأول — غالبًا كل حاجة بتتحل برسالة واحدة.",
          },
        ],
      },
      {
        id: "contact",
        title: { en: "Contact", ar: "التواصل" },
        body: [
          {
            en: `Questions about an order or these terms? Message us on WhatsApp at ${WHATSAPP_LABEL}. We answer Sunday to Thursday, 10:00–18:00 Cairo time.`,
            ar: `أسئلة بشأن طلب أو هذه الشروط؟ كلّمنا على واتساب على ${WHATSAPP_LABEL}. نرد من الأحد إلى الخميس، ١٠:٠٠–١٨:٠٠ بتوقيت القاهرة.`,
          },
        ],
      },
    ],
  },
  ];
}

export const POLICIES = buildPolicies({
  shippingFlat: BRAND.shippingFlat,
  codFee: BRAND.codFee,
  expressFee: BRAND.expressFee,
});

export type PolicyOverride = {
  intro?: Bi;
  sections?: Array<{ title: Bi; body: Bi[]; points?: Bi[] }>;
};

/** Apply dashboard policy overrides (intro and/or sections) over built-in copy. */
export function applyPolicyOverrides(
  policies: Policy[],
  overrides?: Partial<Record<string, PolicyOverride>> | null
): Policy[] {
  if (!overrides) return policies;
  return policies.map((p) => {
    const o = overrides[p.slug];
    if (!o) return p;
    return {
      ...p,
      ...(o.intro ? { intro: o.intro } : {}),
      ...(o.sections?.length
        ? {
            sections: o.sections.map((s, i) => ({
              id: `${p.slug}-s${i}`,
              title: s.title,
              body: s.body,
              ...(s.points?.length ? { points: s.points } : {}),
            })),
          }
        : {}),
    };
  });
}

export const POLICY_MAP = Object.fromEntries(
  POLICIES.map((policy) => [policy.slug, policy])
) as Record<PolicySlug, Policy>;

export const POLICY_SLUGS = POLICIES.map((p) => p.slug);
