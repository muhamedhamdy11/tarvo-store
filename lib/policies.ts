import { BRAND, type Bi } from "./data";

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

export const POLICIES: Policy[] = [
  {
    slug: "shipping",
    label: { en: "Shipping", ar: "الشحن" },
    title: { en: "Shipping & delivery.", ar: "الشحن والتوصيل." },
    intro: {
      en: "Made in Cairo, delivered across Egypt. Every order is wrapped by hand and leaves the studio within one working day.",
      ar: "مصنوع في القاهرة، وبيوصل لكل مصر. كل أوردر بيتلف بإيدينا وبيخرج من الاستوديو خلال يوم عمل واحد.",
    },
    reading: { en: "4 min read", ar: "٤ دقائق قراءة" },
    stats: [
      {
        value: { en: "1–2", ar: "١–٢" },
        label: { en: "days · Cairo & Giza", ar: "يوم · القاهرة والجيزة" },
      },
      {
        value: { en: "2–5", ar: "٢–٥" },
        label: { en: "days · other governorates", ar: "أيام · باقي المحافظات" },
      },
      {
        value: { en: "2,500", ar: "٢٥٠٠" },
        label: { en: "EGP · free shipping from", ar: "ج.م · شحن مجاني بدءاً من" },
      },
    ],
    sections: [
      {
        id: "where",
        title: { en: "Where we deliver", ar: "بنوصل فين" },
        body: [
          {
            en: "Drop 001 ships anywhere in Egypt. We do not ship internationally yet — if you are outside Egypt, join the list and we will tell you the moment we do.",
            ar: "دروب ٠٠١ بيتبعت لأي مكان في مصر. لسه مبنشحنش خارج مصر — لو أنت بره مصر، انضم للقائمة وهنقولك أول ما نبدأ.",
          },
        ],
      },
      {
        id: "timing",
        title: { en: "How long it takes", ar: "بياخد وقت قد إيه" },
        body: [
          {
            en: "Orders placed before 2pm Sunday to Thursday are packed the same day. Orders placed on Friday or Saturday leave the studio on Sunday morning.",
            ar: "الأوردرات اللي بتتطلب قبل ٢ الظهر من الحد للخميس بتتجهز نفس اليوم. أوردرات الجمعة والسبت بتخرج من الاستوديو صباح الحد.",
          },
          {
            en: "Standard delivery takes 2–4 working days across Egypt, and next working day in Cairo and Giza with express. Remote areas may take one or two extra days; we will always tell you if that happens.",
            ar: "التوصيل العادي بياخد ٢–٤ أيام عمل لكل مصر، ويوم العمل اللي بعده في القاهرة والجيزة مع التوصيل السريع. المناطق البعيدة ممكن تاخد يوم أو يومين زيادة؛ وهنقولك لو ده حصل.",
          },
        ],
        points: [
          {
            en: "Express is available for Cairo and Giza only.",
            ar: "التوصيل السريع متاح للقاهرة والجيزة بس.",
          },
          {
            en: "Working days exclude Fridays, Saturdays and public holidays.",
            ar: "أيام العمل ما بتشملش الجمعة والسبت والإجازات الرسمية.",
          },
        ],
      },
      {
        id: "cost",
        title: { en: "What it costs", ar: "الشحن بكام" },
        body: [
          {
            en: `Standard shipping is a flat ${BRAND.shippingFlat} EGP. It is free on orders of ${BRAND.freeShippingFrom.toLocaleString("en-US")} EGP or more after any discount. Cash on delivery adds a ${BRAND.codFee} EGP handling fee.`,
            ar: `الشحن العادي ثابت ${BRAND.shippingFlat} ج.م. ومجاني على الأوردرات من ${BRAND.freeShippingFrom.toLocaleString("ar-EG")} ج.م أو أكتر بعد أي خصم. الدفع عند الاستلام بيضيف ${BRAND.codFee} ج.م مصاريف تحصيل.`,
          },
          {
            en: "The exact amount is always shown at checkout before you pay. We do not add packaging or hidden fees.",
            ar: "المبلغ بالظبط بيظهر دايماً في الشيك أوت قبل ما تدفع. مفيش مصاريف تغليف أو رسوم مخفية.",
          },
        ],
      },
      {
        id: "tracking",
        title: { en: "Tracking your order", ar: "تتبع أوردرك" },
        body: [
          {
            en: "When the courier collects your parcel, we send a tracking link by SMS and email. The courier will call you before arriving.",
            ar: "لما المندوب يستلم الشحنة، بنبعتلك لينك تتبع برسالة وإيميل. والمندوب هيكلمك قبل ما يوصل.",
          },
        ],
      },
      {
        id: "missed",
        title: { en: "If you miss the courier", ar: "لو المندوب مجاش عليك" },
        body: [
          {
            en: "The courier will try twice. If both attempts fail, the parcel comes back to the studio. We can send it again for the standard shipping fee.",
            ar: "المندوب هيحاول مرتين. لو المحاولتين فشلوا، الشحنة بترجع للاستوديو. نقدر نبعتها تاني بمصاريف الشحن العادية.",
          },
          {
            en: "Need to change your address or phone number? Message us on WhatsApp before dispatch and we will update it at no cost.",
            ar: "محتاج تغيّر العنوان أو الرقم؟ كلمنا واتساب قبل الشحن وهنعدّلهم من غير أي مصاريف.",
          },
        ],
      },
      {
        id: "delays",
        title: { en: "Delays and the unexpected", ar: "التأخير والظروف الطارئة" },
        body: [
          {
            en: "Weather, public holidays and courier backlogs can occasionally add a day. If something is delayed, we will contact you with a real update — not an automated apology.",
            ar: "الطقس والإجازات الرسمية وزحمة الشحن ممكن يضيفوا يوم أحياناً. لو حصل تأخير، هنكلمك بتحديث حقيقي — مش اعتذار آلي.",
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
      ar: "الهدوم لازم تناسب حياتك فعلًا. لو قطعة مش مظبوطة، رجّعها خلال ١٤ يوم — غير مستخدمة وبالتيجز.",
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
        value: { en: "7–14", ar: "٧–١٤" },
        label: { en: "days for refunds", ar: "يوم لاسترداد المبلغ" },
      },
    ],
    sections: [
      {
        id: "window",
        title: { en: "The 14-day window", ar: "مهلة الـ ١٤ يوم" },
        body: [
          {
            en: "You have 14 days from the day your order is delivered to tell us you want to return or exchange a piece.",
            ar: "عندك ١٤ يوم من يوم استلام الأوردر تقولنا إنك عايز ترجّع أو تستبدل قطعة.",
          },
          {
            en: "To be accepted, pieces must be unworn, unwashed and unaltered, with the original tags attached and in their original packaging. Trying something on indoors is exactly what we want you to do.",
            ar: "عشان نقبل الإرجاع، القطع لازم تكون غير مستخدمة وغير مغسولة وغير معدّلة، وبالتيجز الأصلية وفي تغليفها الأصلي. إنك تجربها في البيت ده بالظبط اللي عايزينك تعمله.",
          },
        ],
      },
      {
        id: "how",
        title: { en: "How to start a return", ar: "تبدأ الإرجاع إزاي" },
        body: [
          {
            en: "Message us on WhatsApp or email with your order number and the piece you want to return. We will arrange a courier pickup and send you a label.",
            ar: "كلمنا واتساب أو ابعت إيميل برقم الأوردر والقطعة اللي عايز ترجّعها. هنرتب استلام مع المندوب ونبعتلك البوليصة.",
          },
        ],
        points: [
          {
            en: "Return shipping is 60 EGP, deducted from the refund.",
            ar: "مصاريف إرجاع الشحن ٦٠ ج.م وبتتخصم من المبلغ المسترد.",
          },
          {
            en: "Your first exchange is free. Subsequent exchanges are 60 EGP.",
            ar: "أول استبدال مجاني. الاستبدال اللي بعده بـ ٦٠ ج.م.",
          },
          {
            en: "Faulty pieces are always our cost — return shipping and replacement.",
            ar: "القطع المعيبة على حسابنا دايماً — الشحن والاستبدال.",
          },
        ],
      },
      {
        id: "refunds",
        title: { en: "Refunds", ar: "استرداد المبلغ" },
        body: [
          {
            en: "Once the piece reaches the studio and passes a quick inspection, we refund within 7–14 working days. Card and wallet refunds go back to the original payment method. Cash-on-delivery orders are refunded by bank transfer or wallet — we will ask which you prefer.",
            ar: "لما القطعة توصل الاستوديو وتعدّي فحص سريع، بنرجّع المبلغ خلال ٧–١٤ يوم عمل. الكارت والمحفظة بيرجعوا لنفس وسيلة الدفع. أوردرات الكاش بتترد بتحويل بنكي أو محفظة — وهنسألك تفضل إيه.",
          },
        ],
      },
      {
        id: "exceptions",
        title: { en: "What cannot be returned", ar: "إيه اللي مينفعش يترجع" },
        body: [
          {
            en: "For hygiene and fairness, final-sale pieces and anything worn, washed, altered or missing its tags cannot be returned. If a piece was marked final sale, it will say so on the product page and at checkout.",
            ar: "للنظافة والعدالة، القطع المخصومة نهائياً أو أي قطعة اتلبست أو اتغسلت أو اتعدلت أو التيجز بتاعتها ضاعت مينفعش تترجع. لو قطعة final sale، ده بيبان في صفحة المنتج وفي الشيك أوت.",
          },
        ],
      },
      {
        id: "faulty",
        title: { en: "If something is wrong", ar: "لو في حاجة غلط" },
        body: [
          {
            en: "If a piece arrives damaged, faulty or not what you ordered, message us within 48 hours with a photo. We will repair, replace or refund it — your choice — and cover every shipping cost.",
            ar: "لو قطعة وصلت تالفة أو فيها عيب أو مش اللي طلبته، كلمنا خلال ٤٨ ساعة ومعاك صورة. هنصلّح أو نستبدل أو نرجّع الفلوس — انت تختار — ومصاريف الشحن كلها علينا.",
          },
        ],
      },
      {
        id: "help",
        title: { en: "Not sure about a size?", ar: "مش متأكد من المقاس؟" },
        body: [
          {
            en: "Send us your height, usual size and how you like things to fit. We will tell you honestly which size to take — it is cheaper for everyone than a return.",
            ar: "ابعتلنا طولك ومقاسك المعتاد وبتحب اللبس يكون واسع ولا مظبوط. هنقولك بصراحة تاخد أنهي مقاس — ده أرخص للطرفين من الإرجاع.",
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
      ar: "بنجمع أقل حاجة محتاجينها عشان ناخد أوردرك ونوصّله ونحسّن المتجر. ومبنبيعش بياناتك. أبداً.",
    },
    reading: { en: "6 min read", ar: "٦ دقائق قراءة" },
    sections: [
      {
        id: "who",
        title: { en: "Who is responsible", ar: "مين المسؤول" },
        body: [
          {
            en: `TARVO is an independent label based in Cairo, Egypt. For anything in this policy, write to ${BRAND.email} and a person — not a bot — will reply.`,
            ar: `تارفو براند مستقل مقره القاهرة، مصر. لأي حاجة في السياسة دي، اكتب على ${BRAND.email} وحد من الفريق — مش بوت — هيرد عليك.`,
          },
        ],
      },
      {
        id: "collect",
        title: { en: "What we collect", ar: "بنجمع إيه" },
        body: [
          {
            en: "When you order, we collect your name, email, phone number, delivery address and order details. When you join the list, we collect your email and language preference.",
            ar: "لما تطلب، بنجمع اسمك وإيميلك ورقمك وعنوان التوصيل وتفاصيل الأوردر. ولما تنضم للقائمة، بنجمع إيميلك ولغة الموقع اللي بتفضلها.",
          },
        ],
        points: [
          {
            en: "We never store full card numbers — payments are handled by our payment provider.",
            ar: "عمرنا ما بنخزن رقم كارت كامل — الدفع بيتعالج عند مزود الدفع.",
          },
          {
            en: "Technical data (browser, device, approximate location) is used only in aggregate.",
            ar: "البيانات التقنية (المتصفح، الجهاز، الموقع التقريبي) بتستخدم بشكل مجمّع بس.",
          },
        ],
      },
      {
        id: "why",
        title: { en: "Why we use it", ar: "بنستخدمها ليه" },
        body: [
          {
            en: "To confirm and deliver your order, answer your messages, handle returns, prevent fraud, and — only with your permission — understand how the shop is used so we can make it better.",
            ar: "عشان نأكد ونوصّل أوردرك، نرد على رسائلك، نتعامل مع الإرجاع، نمنع الاحتيال، وبس بموافقتك — نفهم المتجر بيتستخدم إزاي عشان نحسّنه.",
          },
        ],
      },
      {
        id: "cookies",
        title: { en: "Cookies & analytics", ar: "الكوكيز والتحليلات" },
        body: [
          {
            en: "Essential cookies keep your bag, remember your language and store your cookie choice. They are always on because the shop cannot work without them.",
            ar: "الكوكيز الضرورية بتحفظ سلتك وتفتكر لغتك وتخزن اختيارك للكوكيز. دي شغالة دايماً لأن المتجر مش بيشتغل من غيرها.",
          },
          {
            en: "With your permission, we use Google Analytics and Meta Pixel to see which pieces and pages people use. They are never loaded before you accept, and you can change your choice at any time from “Cookie settings” in the footer.",
            ar: "بموافقتك، بنستخدم Google Analytics وMeta Pixel عشان نعرف الناس بتستخدم أنهي قطع وصفحات. مش بيتم تحميلهم قبل ما توافق، وتقدر تغيّر اختيارك في أي وقت من «إعدادات الكوكيز» في الفوتر.",
          },
        ],
        points: [
          {
            en: "No advertising cookies are set unless you accept all.",
            ar: "مفيش كوكيز إعلانات بتتحط إلا لو وافقت على الكل.",
          },
          {
            en: "Analytics data is kept for up to 14 months.",
            ar: "بيانات التحليلات بتتحفظ لحد ١٤ شهر.",
          },
        ],
      },
      {
        id: "sharing",
        title: { en: "Who we share it with", ar: "بنشاركها مع مين" },
        body: [
          {
            en: "Only the people who help us run the shop: the courier delivering your parcel, the payment provider processing your payment, our email provider, and our analytics providers if you agree. They may only use the data to do that job.",
            ar: "بس الناس اللي بيساعدونا نشغّل المتجر: المندوب اللي بيوصّل الشحنة، مزود الدفع اللي بيعالج دفعك، مزود الإيميل، ومزودي التحليلات لو وافقت. ودول مسموح لهم يستخدموا البيانات لشغلهم ده بس.",
          },
        ],
      },
      {
        id: "rights",
        title: { en: "Your rights", ar: "حقوقك" },
        body: [
          {
            en: "You can ask to see, correct or delete your personal data, withdraw consent for analytics, or object to a specific use. Write to us and we will respond within 30 days.",
            ar: "تقدر تطلب تشوف أو تصحح أو تمسح بياناتك الشخصية، تسحب موافقتك على التحليلات، أو تعترض على استخدام معين. اكتبلنا وهنرد خلال ٣٠ يوم.",
          },
          {
            en: "You also have the right to complain to the Egyptian Personal Data Protection Centre under Law 151 of 2020.",
            ar: "وليك الحق تعمل شكوى عند مركز حماية البيانات الشخصية المصري وفقاً للقانون ١٥١ لسنة ٢٠٢٠.",
          },
        ],
      },
      {
        id: "retention",
        title: { en: "How long we keep it", ar: "بنحتفظ بيها قد إيه" },
        body: [
          {
            en: "Order records are kept for seven years because Egyptian accounting law requires it. Marketing emails are kept until you unsubscribe. Analytics data is kept for up to 14 months.",
            ar: "سجلات الأوردرات بتتحفظ ٧ سنين لأن قانون المحاسبة المصري بيطلب كده. إيميلات التسويق بتتحفظ لحد ما تلغي الاشتراك. بيانات التحليلات بتتحفظ لحد ١٤ شهر.",
          },
        ],
      },
      {
        id: "security",
        title: { en: "Security", ar: "الأمان" },
        body: [
          {
            en: "The shop runs over HTTPS. Access to order data is limited to the people who need it, and payment data never touches our servers in full.",
            ar: "المتجر شغال على HTTPS. الوصول لبيانات الأوردرات محدود للناس اللي محتاجاها، وبيانات الدفع عمرها ما بتوصل لسيرفراتنا كاملة.",
          },
        ],
      },
      {
        id: "contact",
        title: { en: "Changes & contact", ar: "التغييرات والتواصل" },
        body: [
          {
            en: `If this policy changes, we will update the date at the top and — for anything significant — tell you by email. Questions: ${BRAND.email}.`,
            ar: `لو السياسة دي اتغيرت، هنحدّث التاريخ اللي فوق — ولو التغيير مهم، هنقولك بإيميل. للأسئلة: ${BRAND.email}.`,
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
      ar: "النسخة القصيرة: اطلب بصدق، ادفع السعر اللي شايفه، وإحنا هنعمل ونوصّل القطعة بعناية. ودي النسخة الأطول.",
    },
    reading: { en: "6 min read", ar: "٦ دقائق قراءة" },
    sections: [
      {
        id: "about",
        title: { en: "About these terms", ar: "عن الشروط دي" },
        body: [
          {
            en: "These terms apply when you order from TARVO. By placing an order you accept them, along with our shipping, returns and privacy policies.",
            ar: "الشروط دي بتنطبق لما تطلب من تارفو. بتأكيد الأوردر إنت بتقبلها، ومعاها سياسات الشحن والاسترجاع والخصوصية.",
          },
        ],
      },
      {
        id: "orders",
        title: { en: "Orders & acceptance", ar: "الأوردرات والقبول" },
        body: [
          {
            en: "An order is an offer to buy. We accept it when we send your confirmation email. Until then, we may decline an order — for example if a piece sells out, if the price was clearly wrong, or if we suspect fraud.",
            ar: "الأوردر هو عرض للشراء. إحنا بنقبله لما نبعتلك إيميل التأكيد. لحد ساعتها، ممكن نرفض أوردر — مثلاً لو قطعة خلصت، أو السعر كان غلط بشكل واضح، أو لو شكينا في احتيال.",
          },
          {
            en: "If we decline after payment, we refund you in full.",
            ar: "لو رفضنا بعد الدفع، بنرجّعلك المبلغ كامل.",
          },
        ],
      },
      {
        id: "prices",
        title: { en: "Prices & payment", ar: "الأسعار والدفع" },
        body: [
          {
            en: "All prices are in Egyptian pounds and include any applicable taxes. Shipping and cash-on-delivery fees are shown separately at checkout before you pay.",
            ar: "كل الأسعار بالجنيه المصري وبتشمل أي ضرائب مطبقة. مصاريف الشحن والدفع عند الاستلام بتظهر منفصلة في الشيك أوت قبل ما تدفع.",
          },
          {
            en: "We may change prices, but never after you have placed an order. Payment is taken by our payment provider; we do not store your full card details.",
            ar: "ممكن نغيّر الأسعار، لكن عمرنا ما بنغيّرها بعد ما تعمل أوردر. الدفع بيتم عن طريق مزود الدفع؛ وإحنا مش بنخزن تفاصيل كارتك كاملة.",
          },
        ],
      },
      {
        id: "promotions",
        title: { en: "Promotions & sets", ar: "العروض والسِتات" },
        body: [
          {
            en: "Promo codes apply to the pieces in your bag, one code per order, and cannot be combined unless we say so. A set discount applies when the qualifying pieces are in the same order. We may end a promotion at any time, but not retroactively.",
            ar: "أكواد الخصم بتتطبق على القطع اللي في سلتك، كود واحد لكل أوردر، ومش بتتجمع إلا لو قلنا غير كده. خصم السِت بيتطبق لما القطع المؤهلة تكون في نفس الأوردر. وممكن نوقف أي عرض في أي وقت، لكن مش بأثر رجعي.",
          },
        ],
      },
      {
        id: "product",
        title: { en: "Product information", ar: "معلومات المنتج" },
        body: [
          {
            en: "We describe every piece as accurately as we can. Natural fibres and hand-finished details vary slightly — that is part of the material, not a defect. Screens render colour differently; if a colour matters, ask us for a photo in daylight.",
            ar: "بنوصف كل قطعة بأكبر دقة ممكنة. الألياف الطبيعية والتفاصيل المشطبة بإيد بتختلف شوية — ده جزء من الخامة مش عيب. الشاشات بتعرض اللون بشكل مختلف؛ لو اللون مهم، اطلب مننا صورة في نور النهار.",
          },
        ],
      },
      {
        id: "ip",
        title: { en: "Our designs & words", ar: "تصميماتنا وكلامنا" },
        body: [
          {
            en: "The TARVO name, the T mark, our product designs, photography and copy belong to us. Please do not reproduce them commercially without written permission.",
            ar: "اسم تارفو، علامة الـ T، تصميمات منتجاتنا، الصور، والنصوص بتاعتنا. من فضلك متعيدش استخدامهم تجارياً من غير إذن مكتوب.",
          },
        ],
      },
      {
        id: "liability",
        title: { en: "Liability", ar: "المسؤولية" },
        body: [
          {
            en: "Nothing in these terms limits your rights under Egyptian consumer law. Beyond those rights, we are not liable for indirect losses such as lost time or opportunity.",
            ar: "مفيش في الشروط دي حاجة بتقلل حقوقك تحت قانون حماية المستهلك المصري. وبعيد عن الحقوق دي، إحنا مش مسؤولين عن خسائر غير مباشرة زي ضياع وقت أو فرصة.",
          },
        ],
      },
      {
        id: "law",
        title: { en: "Governing law", ar: "القانون الحاكم" },
        body: [
          {
            en: "These terms are governed by the laws of the Arab Republic of Egypt, and the courts of Cairo have jurisdiction. If something goes wrong, talk to us first — almost everything is easier over a message.",
            ar: "الشروط دي بيحكمها قانون جمهورية مصر العربية، ومحاكم القاهرة هي المختصة. لو حصلت مشكلة، كلمنا الأول — تقريباً كل حاجة أسهل برسالة.",
          },
        ],
      },
      {
        id: "contact",
        title: { en: "Contact", ar: "التواصل" },
        body: [
          {
            en: `Questions about an order or these terms: ${BRAND.email}. We answer Sunday to Thursday, 10:00–18:00 Cairo time.`,
            ar: `أسئلة عن أوردر أو عن الشروط دي: ${BRAND.email}. بنرد من الحد للخميس، ١٠ الصبح لـ ٦ المغرب بتوقيت القاهرة.`,
          },
        ],
      },
    ],
  },
];

export const POLICY_MAP = Object.fromEntries(
  POLICIES.map((policy) => [policy.slug, policy])
) as Record<PolicySlug, Policy>;

export const POLICY_SLUGS = POLICIES.map((p) => p.slug);
