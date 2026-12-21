import {
  BRAND,
  COMPLETE_LOOKS,
  recommendedSize,
  stockOf,
  type CategoryDef,
  type Product,
  type PromoDef,
} from "@/lib/data";
import { formatEGP } from "@/lib/format";

/**
 * TARVO assistant brain — deterministic, data-driven, zero external cost.
 * Answers from the live catalog (products, colours, sizes, stock), promos,
 * and store policies. Designed so a paid LLM can replace this module later
 * without touching the widget UI.
 */

export type Lang = "ar" | "en";

export type AssistantLink = { label: string; href: string };

export type AssistantReply = {
  text: string;
  links?: AssistantLink[];
  suggestions?: string[];
  products?: Product[];
  addAll?: boolean;
};

export type AssistantState =
  | { flow: "idle" }
  | { flow: "track_order" }
  | { flow: "track_id"; orderId: string }
  | { flow: "size_numbers"; heightCm?: number }
  | { flow: "style_pref" };

export type AssistantCtx = {
  lang: Lang;
  products: Product[];
  promos: PromoDef[];
  categories: CategoryDef[];
  fees: {
    shippingFlat: number;
    codFee: number;
    exchangeFee: number;
    freeShippingThreshold?: number;
    shippingFrom?: number;
    shippingTo?: number;
  };
  /** True when online mobile-wallet checkout (Paymob) is live (PAYMENT_MODE=paymob + keys). */
  onlinePayments?: boolean;
  /** True when the dashboard's manual Etisalat Cash wallet is enabled. */
  manualWallet?: boolean;
  /** Dashboard wallet number (normalised 01xxxxxxxxx) when manual wallet is live. */
  walletNumber?: string;
  /** Dashboard wallet display name (account holder) when set. */
  walletName?: string;
  /** True when the owner paused new orders from the dashboard. */
  orderingPaused?: boolean;
  whatsapp?: string;
  prefs?: { size?: string; style?: "calm" | "bold"; gender?: "men" | "women" };
};

const L = (lang: Lang, ar: string, en: string) => (lang === "ar" ? ar : en);

/** Normalize Arabic/English text for keyword matching. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ـ‌]/g, "")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\s+/g, " ")
    .trim();
}

const has = (n: string, ...words: string[]) => words.some((w) => n.includes(w));

export function parseOrderId(text: string): string | null {
  const m = text.toUpperCase().replace(/\s+/g, "").match(/TRV-[A-Z0-9]{5,12}/);
  return m ? m[0] : null;
}

export const trackAskId = (lang: Lang) =>
  L(lang, "تمام، اكتب رقم طلبك (بيبدأ بـ TRV-).", "Sure — type your order number (starts with TRV-).");

export const trackAskIdentifier = (lang: Lang) =>
  L(
    lang,
    "تمام. اكتب رقم الموبايل أو الإيميل اللي اشتريت بيه عشان أفتح طلبك بأمان.",
    "Got it. Now type the mobile number or email you ordered with so I can open your order securely."
  );

export const trackBadId = (lang: Lang) =>
  L(
    lang,
    "الرقم ده مش مظبوط. اكتب رقم الطلب زي ما هو في الإيصال أو صفحة التأكيد (TRV-XXXXXXX).",
    "That doesn't look right. Type the order number exactly as shown on your receipt (TRV-XXXXXXX)."
  );

export const trackNotFound = (lang: Lang) =>
  L(
    lang,
    "للأسف ملقتش طلب مطابق للبيانات دي. اتأكد من رقم الطلب والموبايل أو الإيميل، أو كلمنا على واتساب وهنساعدك.",
    "I couldn't find an order matching those details. Check the order number and mobile/email, or WhatsApp us and we'll help."
  );

export const trackLookupError = (lang: Lang) =>
  L(
    lang,
    "حصلت مشكلة مؤقتة. جرّب تاني بعد شوية أو كلمنا على واتساب.",
    "Something went wrong. Try again in a moment, or WhatsApp us."
  );

const STATUS_LABEL: Record<string, { ar: string; en: string }> = {
  new: { ar: "تم استلام الطلب", en: "Received" },
  packed: { ar: "قيد التجهيز عندنا", en: "Being prepared" },
  shipped: { ar: "مستلم من المندوب", en: "Picked up by the courier" },
  in_transit: { ar: "في الطريق إليك", en: "On the way" },
  delivered: { ar: "تم التوصيل", en: "Delivered" },
  returned: { ar: "مرتجع", en: "Returned" },
  cancelled: { ar: "تم الإلغاء", en: "Cancelled" },
};

type PublicOrderLike = {
  id?: string;
  status?: string;
  total?: number;
  updatedAt?: string;
  createdAt?: string;
  items?: Array<{ name?: { ar?: string; en?: string } | string; size?: string; qty?: number }>;
  shipment?: { carrier?: string; trackingNumber?: string; trackingUrl?: string } | null;
};

/** One-paragraph order summary for chat (called after a verified lookup). */
export function formatOrderSummary(order: PublicOrderLike, lang: Lang): AssistantReply {
  const status = STATUS_LABEL[order.status ?? ""] ?? STATUS_LABEL.new;
  const lines: string[] = [];
  lines.push(
    L(
      lang,
      `طلبك ${order.id ?? ""} حالته: ${lang === "ar" ? status.ar : status.en}.`,
      `Order ${order.id ?? ""} status: ${lang === "ar" ? status.ar : status.en}.`
    )
  );
  if (order.items?.length) {
    const items = order.items
      .map((it) => {
        const name =
          typeof it.name === "string" ? it.name : lang === "ar" ? it.name?.ar || it.name?.en : it.name?.en || it.name?.ar;
        return `${name ?? ""}${it.size ? ` (${it.size})` : ""}${it.qty && it.qty > 1 ? ` ×${it.qty}` : ""}`;
      })
      .join(lang === "ar" ? "، " : ", ");
    if (items) lines.push(L(lang, `القطع: ${items}.`, `Items: ${items}.`));
  }
  if (typeof order.total === "number") {
    lines.push(L(lang, `الإجمالي: ${formatEGP(order.total, lang)}.`, `Total: ${formatEGP(order.total, lang)}.`));
  }
  const ship = order.shipment;
  if (ship?.carrier || ship?.trackingNumber) {
    lines.push(
      L(
        lang,
        `الشحن مع ${ship.carrier ?? ""}${ship.trackingNumber ? ` — رقم التتبع ${ship.trackingNumber}` : ""}.`,
        `Courier: ${ship.carrier ?? ""}${ship.trackingNumber ? ` — tracking ${ship.trackingNumber}` : ""}.`
      )
    );
  }
  if (order.status === "delivered") {
    lines.push(
      L(lang, "لو المقاس مش مناسب، تقدر تستبدله خلال ١٤ يوم من صفحة تتبع الطلب.", "If the size isn't right, you can exchange within 14 days from the tracking page.")
    );
  }
  return {
    text: lines.join("\n"),
    links: [
      {
        label: L(lang, "تتبع طلبك بالتفصيل", "Track your order"),
        href: "/orders",
      },
      ...(ship?.trackingUrl ? [{ label: L(lang, "تتبع الشحنة", "Track shipment"), href: ship.trackingUrl }] : []),
    ],
    suggestions: commonSuggestions(lang),
  };
}

const commonSuggestions = (lang: Lang): string[] =>
  lang === "ar"
    ? ["الشحن بكام ويوصل إمتى؟", "الاسترجاع والاستبدال إزاي؟", "عايز أكلم حد من الفريق"]
    : ["How much is shipping and when does it arrive?", "How do returns and exchanges work?", "I want to talk to a person"];

export function greeting(lang: Lang): AssistantReply {
  return {
    text: L(
      lang,
      "أهلًا بيك في TARVO — أنا TAVI، مساعدك الشخصي في الستايل. موجود أساعدك تلاقي القطعة اللي تناسب ذوقك، من غير ضغط ولا كلام روبوتات. تحب نبدأ بإيه؟",
      "Hey! Welcome to TARVO — I'm TAVI, your personal style companion. I'm here to help you find pieces that fit your taste, no pressure. Where shall we start?"
    ),
    suggestions:
      lang === "ar"
        ? ["ساعدني ألاقي ستايلي", "وريني الجديد", "ساعدني أختار طقم", "عايز أتابع طلبي"]
        : ["Find my style", "Show me new arrivals", "Help me choose an outfit", "Track my order"],
  };
}

const whatsappLink = (lang: Lang, digits: string, contextMsg?: string) => {
  const text =
    contextMsg ??
    (lang === "ar"
      ? "مرحبًا TARVO، محتاج مساعدة."
      : "Hi TARVO, I need some help.");
  return { label: L(lang, "كلمنا على واتساب", "Chat on WhatsApp"), href: `https://wa.me/${digits}?text=${encodeURIComponent(text)}` };
};

function productMatches(q: string, products: Product[], categories: CategoryDef[]): Product[] {
  const tokens = new Set(q.split(" ").filter((w) => w.length > 1));
  const catLabel = new Map(categories.map((c) => [c.key, normTokens(c.label.ar) + " " + normTokens(c.label.en)]));
  const scored = products.map((p) => {
    const hay = [
      normTokens(p.name.ar), normTokens(p.name.en),
      normTokens(p.subtitle.ar), normTokens(p.subtitle.en),
      normTokens(p.category), catLabel.get(p.category) ?? "",
      ...p.colors.map((c) => normTokens(c.name.ar) + " " + normTokens(c.name.en)),
      normTokens(p.fabric.ar), normTokens(p.fabric.en),
    ].join(" ");
    const hayWords = hay.split(" ").filter((w) => w.length > 2);
    let score = 0;
    for (const t of tokens) {
      if (t.length <= 2) continue;
      // Arabic-friendly match: strip the definite article "ال" and allow
      // either-direction substring overlap (التيشيرت ↔ تيشيرت, القطني ↔ قطن).
      const core = t.startsWith("ال") && t.length > 4 ? t.slice(2) : t;
      if (hayWords.some((w) => w === core || w.includes(core) || core.includes(w))) score += 1;
    }
    return { p, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.p);
}

function normTokens(s: string): string {
  return normalize(s);
}

function findSizeIn(q: string, product: Product): string | undefined {
  const tokens = q.split(" ");
  return product.sizes.find((s) => tokens.includes(s.toLowerCase()) || tokens.includes(s));
}

function findColorIn(q: string, product: Product) {
  return product.colors.find(
    (c) => q.includes(normalize(c.name.ar)) || q.includes(normalize(c.name.en))
  );
}

function productSummaryLine(p: Product, lang: Lang): string {
  const name = lang === "ar" ? p.name.ar : p.name.en;
  const colors = p.colors.map((c) => (lang === "ar" ? c.name.ar : c.name.en)).join(lang === "ar" ? "، " : ", ");
  return L(lang, `${name} — ${formatEGP(p.price, lang)} (${colors}).`, `${name} — ${formatEGP(p.price, lang)} (${colors}).`);
}

function recommendSize(heightCm: number, weightKg: number, kind: "tops" | "bottoms", sizes: string[], lang: Lang): string | null {
  const topsBands = [55, 65, 75, 85, 95]; // kg upper bounds for XS..XXL
  const bottomsBands = [55, 62, 70, 78, 86]; // kg upper bounds for 28..38
  const bands = kind === "tops" ? topsBands : bottomsBands;
  let idx = bands.findIndex((b) => weightKg <= b);
  if (idx < 0) idx = bands.length - 1;
  // Tall frames usually size up one for a balanced fit.
  if (heightCm >= 185) idx = Math.min(sizes.length - 1, idx + 1);
  return sizes[idx] ?? sizes[0] ?? null;
}

export function answerQuestion(
  raw: string,
  ctx: AssistantCtx,
  state: AssistantState
): { reply: AssistantReply; nextState: AssistantState } {
  const { lang, products, promos, categories } = ctx;
  const q = normalize(raw);
  const idle: AssistantState = { flow: "idle" };

  // ── Flow continuations ────────────────────────────────────────────────
  if (state.flow === "track_order") {
    const id = parseOrderId(raw);
    if (id) {
      return {
        reply: { text: trackAskIdentifier(lang) },
        nextState: { flow: "track_id", orderId: id },
      };
    }
    return { reply: { text: trackBadId(lang), suggestions: commonSuggestions(lang) }, nextState: state };
  }
  if (state.flow === "track_id") {
    // Widget intercepts this state for the lookup call; safety net only.
    return {
      reply: { text: L(lang, "اكتب رقم الموبايل أو الإيميل اللي اشتريت بيه.", "Type the mobile or email you ordered with."), suggestions: commonSuggestions(lang) },
      nextState: state,
    };
  }
  if (state.flow === "style_pref") {
    const bold = has(q, "جريء", "جريئ", "يلفت", "ملفت", "bold", "statement");
    const calm = has(q, "هادي", "هادئ", "بسيط", "minimal", "calm", "ساده", "سادة");
    const picks = bold && !calm ? [...products].reverse().slice(0, 3) : products.slice(0, 3);
    const list = picks.length ? picks : bold && !calm ? [...products].slice(-3) : products.slice(0, 3);
    return {
      reply: {
        text: L(
          lang,
          bold && !calm
            ? "اختيار جريء وجميل! دي قطع تلفت النظر وتتكلم عن نفسها، وتنفع مع ستايلات كتير:"
            : "ذوق هادي وبسيط — دي قطع أساسية ونضيفة تنفعك كل يوم:",
          bold && !calm
            ? "Bold choice! Pieces that stand out and speak for themselves, and go with lots of looks:"
            : "Calm and minimal — clean everyday essentials that work daily:"
        ),
        products: list,
        links: [{ label: L(lang, "شوف التشكيلة كلها", "Shop the collection"), href: "/shop" }],
        suggestions: lang === "ar" ? ["ساعدني أختار طقم", "الشحن بكام؟", "عايز أتابع طلبي"] : ["Help me choose an outfit", "Shipping cost?", "Track my order"],
      },
      nextState: idle,
    };
  }
  if (state.flow === "size_numbers") {
    const nums = (raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).match(/\d{2,3}/g) ?? []).map(Number);
    const heightCm = state.heightCm ?? nums.find((n) => n >= 120 && n <= 220);
    const weightKg = nums.find((n) => n >= 30 && n <= 200 && n !== heightCm);
    if (heightCm && weightKg) {
      const matched = productMatches(q, products, categories);
      const lower = matched[0];
      const isBottoms = lower?.category === "bottoms";
      const sizes = isBottoms
        ? (lower?.sizes ?? ["28", "30", "32", "34", "36", "38"])
        : (lower?.sizes ?? ["XS", "S", "M", "L", "XL", "XXL"]);
      const rec = recommendSize(heightCm, weightKg, isBottoms ? "bottoms" : "tops", sizes, lang);
      return {
        reply: {
          text: L(
            lang,
            `الأقرب ليك مقاس ${rec} — ده تقدير من طولك ووزنك. لو بين مقاسين، خد الأكبر للقطع الخارجية. راجع دليل المقاسات قياسات القطعة بالسنتيمتر، ولو محتار كلمنا على واتساب بوزنك وطولك وهنأكد معاك.${ctx.prefs?.size ? ` ومقاسك المعتاد اللي قلتلي عليه: ${ctx.prefs.size}.` : ""}`,
            `Your closest size is ${rec} — an estimate from your height and weight. Between sizes? Go up for outerwear. Check the size guide for garment measurements, or WhatsApp us your height and weight and we'll confirm.${ctx.prefs?.size ? ` (your usual size you mentioned: ${ctx.prefs.size}.)` : ""}`
          ),
          links: [
            { label: L(lang, "دليل المقاسات", "Size guide"), href: "/size-guide" },
            whatsappLink(lang, ctx.whatsapp ?? BRAND.whatsapp, lang === "ar" ? "مرحبًا، محتاج مساعدة في اختيار المقاس." : "Hi, I need help picking a size."),
          ],
          suggestions: commonSuggestions(lang),
        },
        nextState: idle,
      };
    }
    if (heightCm) {
      return {
        reply: {
          text: L(lang, "تمام. ووزنك كام بالكيلو؟", "Got it. And your weight in kg?"),
          suggestions: commonSuggestions(lang),
        },
        nextState: { flow: "size_numbers", heightCm },
      };
    }
    return {
      reply: {
        text: L(
          lang,
          "اكتب طولك ووزنك مع بعض، مثال: طولي ١٧٥ ووزني ٨٠.",
          "Type your height and weight together, e.g. height 175, weight 80."
        ),
        suggestions: commonSuggestions(lang),
      },
      nextState: state,
    };
  }

  // ── Greetings / thanks ────────────────────────────────────────────────
  // ── Farewell ──────────────────────────────────────────────────────────
  if (
    has(
      q,
      "مع السلامه",
      "الي اللقاء",
      "اشوفك",
      "باي",
      "في امان الله",
      "تصبح علي خير",
      "goodbye",
      "see you",
      "bye"
    )
  ) {
    return {
      reply: {
        text: L(
          lang,
          "شكرًا لوقتك! أنا هنا دايمًا لما تحتاجني — أشوفك على خير.",
          "Thanks for your time! I'm always here when you need me — see you soon."
        ),
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  if (has(q, "سلام", "مرحب", "هاي", "اهلا", "أهلا", "صباح", "مساء الخير", "hello", "hi ", "hey")) {
    return { reply: greeting(lang), nextState: idle };
  }
  if (has(q, "شكر", "thank", "تسلم", "ممتاز", "تمام كده")) {
    return {
      reply: {
        text: L(lang, "العفو، تحت أمرك في أي وقت.", "You're welcome — here anytime you need us."),
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Human handoff ─────────────────────────────────────────────────────
  if (has(q, "كلم حد", "اكلم حد", "تحدث", "موظف", "فريق", "انسان", "بشري", "شخص حقيقي", "human", "agent", "real person", "talk to someone")) {
    return {
      reply: {
        text: L(
          lang,
          "أكيد — الفريق بيرد على واتساب من الأحد للخميس ١٠ صباحًا–٦ مساءً، وهنكمل معاك هناك على طول. لو بعت الجمعة أو السبت، بنرد أول يوم شغل (الأحد غالبًا).",
          "Of course — the team replies on WhatsApp Sunday–Thursday, 10am–6pm Cairo time, and will pick up right there. Messages sent Friday or Saturday are answered the next working day (usually Sunday)."
        ),
        links: [whatsappLink(lang, ctx.whatsapp ?? BRAND.whatsapp)],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Order tracking ────────────────────────────────────────────────────
  if (has(q, "تتبع", "تتبع طلبي", "اتابع", "أتابع", "فين طلبي", "وصل فين", "حالة الطلب", "track", "where is my order", "order status", "my order")) {
    return { reply: { text: trackAskId(lang) }, nextState: { flow: "track_order" } };
  }

  // ── Ordering paused by the owner ──────────────────────────────────────
  if (
    ctx.orderingPaused &&
    has(q, "اطلب", "أطلب", "اشتري", "أشتري", "شراء", "السلة", "الكارت", "checkout", "place an order", "order now", "buy")
  ) {
    return {
      reply: {
        text: L(
          lang,
          "استقبال الأوردرات الجديدة متوقف مؤقتًا دلوقتي — بنرجع قريب إن شاء الله. تقدر تتفرج على التشكيلة وتسألني عن أي قطعة أو مقاس، أو تكلمنا على واتساب.",
          "New orders are paused for now — we'll be back soon. You can still browse the collection and ask me about any piece or size, or message us on WhatsApp."
        ),
        links: [
          { label: L(lang, "شوف التشكيلة", "Browse the collection"), href: "/shop" },
          whatsappLink(lang, ctx.whatsapp ?? BRAND.whatsapp),
        ],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Problems / complaints / suggestions ──────────────────────────────
  if (has(q, "شكوي", "شكوى", "اقتراح", "عيب في الموقع", "الموقع فيه مشكله", "المتجر فيه مشكله", "complaint", "feedback", "suggestion", "something is broken", "website issue")) {
    const waMsg = L(lang, "مرحبًا TARVO، عندي ملاحظة/مشكلة.", "Hi TARVO, I have an issue/feedback.");
    return {
      reply: {
        text: L(
          lang,
          "آسفين إن حاجة مضايقتك — بنقرا كل الرسائل بنفسنا. ابعتلنا تفاصيل المشكلة على واتساب (أو من نموذج التواصل في صفحة تتبع الطلب) وهنرد عليك في نفس اليوم.",
          "Sorry something wasn't right — we read every message ourselves. Send us the details on WhatsApp (or use the contact form on the order-tracking page) and we'll reply the same day."
        ),
        links: [
          { label: L(lang, "كلمنا على واتساب", "Chat on WhatsApp"), href: `https://wa.me/${ctx.whatsapp ?? BRAND.whatsapp}?text=${encodeURIComponent(waMsg)}` },
          { label: L(lang, "صفحة تتبع الطلب والتواصل", "Track order & contact"), href: "/orders" },
        ],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Change address / cancel or edit an order ─────────────────────────
  if (has(q, "اغير العنوان", "تغيير العنوان", "عنوان الطلب", "اغير عنواني", "تعديل العنوان", "الغي الطلب", "الغاء الطلب", "الغي طلبي", "الغاء طلبي", "تعديل الطلب", "اغير طلبي", "cancel my order", "cancel order", "change my address", "change the address", "change address", "wrong address", "edit my order", "modify my order")) {
    const waMsg = L(lang, "مرحبًا TARVO، محتاج أعدل/ألغي طلبي.", "Hi TARVO, I need to change/cancel my order.");
    return {
      reply: {
        text: L(
          lang,
          "لو الطلب لسه ماتجهّزش، نقدر نعدّل العنوان أو الأوردر — ولو اتشحن، بنساعدك مع المندوب. ابعتلنا رقم الطلب (TRV-…) على واتساب بسرعة، وتقدر برضه تشوف حالة طلبك من صفحة التتبع.",
          "If the order isn't packed yet we can update the address or cancel it — if it has already shipped, we'll help coordinate with the courier. WhatsApp us your order number (TRV-…) as soon as you can, and you can check its status on the tracking page."
        ),
        links: [
          { label: L(lang, "كلمنا على واتساب", "Chat on WhatsApp"), href: `https://wa.me/${ctx.whatsapp ?? BRAND.whatsapp}?text=${encodeURIComponent(waMsg)}` },
          { label: L(lang, "تتبع طلبك", "Track your order"), href: "/orders" },
        ],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Late delivery / where is my parcel ───────────────────────────────
  if (has(q, "متاخر", "تاخير", "لسه مجاش", "لسه موصلش", "اعدادي", "late", "delayed", "still not arrived", "hasn't arrived", "not received yet")) {
    return {
      reply: {
        text: L(
          lang,
          "حقك علينا لو التوصيل اتأخر. المدة المعتادة ١–٣ أيام عمل في القاهرة والجيزة، و٣–٥ أيام عمل في باقي المحافظات. تقدر تشوف آخر حالة لطلبك من صفحة التتبع، ولو عدّت المدة دي كلمنا على واتساب برقم الطلب وهنحقق مع المندوب فورًا.",
          "Sorry if delivery is running late. Normal delivery is 1–3 working days in Cairo & Giza and 3–5 working days elsewhere. Check your order's latest status on the tracking page, and if it's past that window WhatsApp us your order number and we'll chase the courier right away."
        ),
        links: [
          { label: L(lang, "تتبع طلبك", "Track your order"), href: "/orders" },
          whatsappLink(lang, ctx.whatsapp ?? BRAND.whatsapp, lang === "ar" ? "مرحبًا TARVO، طلبي متأخر." : "Hi TARVO, my order is late."),
        ],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Shipping ──────────────────────────────────────────────────────────
  if (has(q, "شحن", "توصيل", "يوصل", "يصل", "امتى يوصل", "مدة التوصيل", "shipping", "delivery", "arrive", "how long")) {
    return {
      reply: {
        text: L(
          lang,
          ctx.fees.shippingFrom && ctx.fees.shippingTo
            ? `الشحن من ${formatEGP(ctx.fees.shippingFrom, lang)} لـ ${formatEGP(ctx.fees.shippingTo, lang)} حسب المحافظة. التوصيل ١–٣ أيام عمل في القاهرة والجيزة، و٣–٥ أيام عمل في باقي المحافظات.${ctx.fees.freeShippingThreshold ? ` والشحن مجاني لطلبات فوق ${formatEGP(ctx.fees.freeShippingThreshold, lang)}.` : ""}`
            : `الشحن ${formatEGP(ctx.fees.shippingFlat, lang)} لكل محافظات مصر. التوصيل ١–٣ أيام عمل في القاهرة والجيزة، و٣–٥ أيام عمل في باقي المحافظات. بعض المناطق البعيدة ممكن تاخد يوم أو يومين زيادة.${ctx.fees.freeShippingThreshold ? ` والشحن مجاني لطلبات فوق ${formatEGP(ctx.fees.freeShippingThreshold, lang)}.` : ""}`,
          ctx.fees.shippingFrom && ctx.fees.shippingTo
            ? `Shipping is ${formatEGP(ctx.fees.shippingFrom, lang)}–${formatEGP(ctx.fees.shippingTo, lang)} depending on your governorate. Delivery takes 1–3 working days in Cairo & Giza, and 3–5 working days across the rest of Egypt.${ctx.fees.freeShippingThreshold ? ` Shipping is free on orders over ${formatEGP(ctx.fees.freeShippingThreshold, lang)}.` : ""}`
            : `Shipping is ${formatEGP(ctx.fees.shippingFlat, lang)} anywhere in Egypt. Delivery takes 1–3 working days in Cairo & Giza, and 3–5 working days across the rest of Egypt. Some remote areas may take a day or two extra.${ctx.fees.freeShippingThreshold ? ` Shipping is free on orders over ${formatEGP(ctx.fees.freeShippingThreshold, lang)}.` : ""}`
        ),
        links: [{ label: L(lang, "تفاصيل الشحن والتوصيل", "Shipping details"), href: "/policies/shipping" }],
        suggestions: lang === "ar" ? ["بكام الهودي؟", "الاسترجاع والاستبدال إزاي؟", "عايز أتابع طلبي"] : ["How much is the hoodie?", "How do returns work?", "Track my order"],
      },
      nextState: idle,
    };
  }

  // ── Returns / exchange ────────────────────────────────────────────────
  if (has(q, "استرجاع", "ارجاع", "إرجاع", "استبدال", "رجع", "بدل", "return", "exchange", "refund")) {
    return {
      reply: {
        text: L(
          lang,
          `تقدر ترجّع أو تستبدل خلال ١٤ يوم من الاستلام، بشرط عدم الاستخدام وبقاء الملصقات. أول استبدال مجاني، والاستبدالات اللي بعده بـ${formatEGP(ctx.fees.exchangeFee, lang)}. ولو هترجّع مقابل استرداد الفلوس، شحن الإرجاع بيتخصم من المبلغ المسترد — والقطع المعيبة على نفقتنا. ورد المبلغ خلال ١٤ يوم كحد أقصى من وصول القطعة. من صفحة تتبع طلبك تقدر تبعت طلب استبدال أو إرجاع مباشرة.`,
          `You can return or exchange within 14 days of delivery — unworn, with tags on. Your first exchange is free; later exchanges are ${formatEGP(ctx.fees.exchangeFee, lang)}. Returning for a refund deducts the return shipping fee from the refund — faulty pieces are on us. Refunds are sent within 14 days of us receiving the piece, at the latest. You can request an exchange or return right from your tracking page.`
        ),
        links: [
          { label: L(lang, "سياسة الاسترجاع والاستبدال", "Returns policy"), href: "/policies/returns" },
          { label: L(lang, "تتبع طلبك", "Track your order"), href: "/orders" },
        ],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Payment ───────────────────────────────────────────────────────────
  if (has(q, "ادفع", "الدفع", "كاش", "كارت", "محفظه", "محفظة", "فيزا", "انستاباي", "فودافون", "اورنج", "we pay", "عند الاستلام", "payment", "pay", "cod", "cash", "visa", "card", "wallet", "instapay")) {
    const walletAnswer = ctx.onlinePayments
      ? L(
          lang,
          "أو بالمحفظة الإلكترونية من صفحة الدفع. مفيش دفع بالكارت.",
          "or by mobile wallet from the checkout page. Cards aren't offered."
        )
      : ctx.manualWallet
        ? L(
            lang,
            `أو بتحويل يدوي على محفظة اتصالات كاش${ctx.walletNumber ? ` (الرقم ${ctx.walletNumber}${ctx.walletName ? ` — ${ctx.walletName}` : ""})` : ""} من صفحة الدفع — تبعت صورة التحويل على واتساب مع رقم الأوردر، والطلب بيتأكد بعد ما نراجع التحويل. مفيش دفع بالكارت.`,
            `or by manual Etisalat Cash transfer${ctx.walletNumber ? ` to ${ctx.walletNumber}${ctx.walletName ? ` (${ctx.walletName})` : ""}` : ""} from the checkout page — send the transfer screenshot on WhatsApp with your order number, and the order is confirmed once we verify the transfer. Cards aren't offered.`
          )
        : L(
            lang,
            "الدفع عند الاستلام بس دلوقتي — مفيش دفع بالمحفظة أو الكارت.",
            "Cash on delivery only for now — no wallet or card payments."
          );
    return {
      reply: {
        text: L(
          lang,
          `الدفع عند الاستلام كاش للمندوب (رسوم تحصيل ${formatEGP(ctx.fees.codFee, lang)})، ${walletAnswer} المبلغ النهائي بيظهر كامل قبل ما تأكد الطلب.`,
          `Pay cash on delivery to the courier (${formatEGP(ctx.fees.codFee, lang)} collection fee), ${walletAnswer} The exact total is shown before you confirm.`
        ),
        links: [{ label: L(lang, "الشحن والتوصيل", "Shipping & delivery"), href: "/policies/shipping" }],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Discount codes ────────────────────────────────────────────────────
  if (has(q, "كود خصم", "كوبون", "خصم", "عرض", "promo", "discount", "code", "coupon", "offer")) {
    const welcome = promos.find((p) => p.code === "FIRSTTIME" && p.active && !(p.expiresAt && Date.parse(p.expiresAt) < Date.now()));
    if (welcome) {
      const val = welcome.amount ? `${formatEGP(welcome.amount, lang)}` : `${welcome.percent}%`;
      return {
        reply: {
          text: L(
            lang,
            `عندنا كود ترحيب لأول طلب: ${welcome.code} — خصم ${val}. اكتبه في السلة وقت الشراء وهيتخصم على طول.`,
            `We have a welcome code for your first order: ${welcome.code} — ${val} off. Type it in your bag at checkout and it applies instantly.`
          ),
          suggestions: lang === "ar" ? ["بكام الهودي؟", "الشحن بكام؟"] : ["How much is the hoodie?", "Shipping cost?"],
        },
        nextState: idle,
      };
    }
    return {
      reply: {
        text: L(lang, "تابعنا على إنستجرام — بننزل العروض والأكواد هناك أول ما تطلع.", "Follow us on Instagram — offers and codes are posted there first."),
        links: [{ label: L(lang, "إنستجرام TARVO", "TARVO on Instagram"), href: "https://www.instagram.com/tarvo_eg" }],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Size help ─────────────────────────────────────────────────────────
  if (has(q, "مقاسي", "اختر مقاس", "اختار مقاس", "مش عارف مقاسي", "ايه المقاس المناسب", "ما هو مقاسي", "اما مقاس", "size", "fit me", "which size", "my size")) {
    return {
      reply: {
        text: L(
          lang,
          "أكيد، أساعدك. اكتب طولك ووزنك مع بعض (مثال: طولي ١٧٥ ووزني ٨٠) وأنا هرشّحلك المقاس الأقرب.",
          "Happy to help. Type your height and weight together (e.g. height 175, weight 80) and I'll suggest your closest size."
        ),
        links: [{ label: L(lang, "دليل المقاسات", "Size guide"), href: "/size-guide" }],
        suggestions: commonSuggestions(lang),
      },
      nextState: { flow: "size_numbers" },
    };
  }
  if (has(q, "دليل المقاسات", "جدول المقاسات", "المقاسات", "مقاساتكم", "قياسات", "size guide", "measurements", "sizes")) {
    return {
      reply: {
        text: L(
          lang,
          "دليل المقاسات بالسنتيمتر موجود هنا — بين مقاسين؟ خد الأكبر للقطع الخارجية، والأصغر للتريكو.",
          "Our size guide has garment measurements in cm — between sizes? Go up for outerwear, down for knits."
        ),
        links: [{ label: L(lang, "افتح دليل المقاسات", "Open size guide"), href: "/size-guide" }],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Policies / privacy / terms ───────────────────────────────────────
  if (has(q, "سياسه الخصوصيه", "سياسه الاستبدال", "سياسه الاسترجاع", "الشروط والاحكام", "الشروط والأحكام", "سياسه الشحن", "سياساتكم", "privacy policy", "terms and conditions", "return policy", "shipping policy", "policies")) {
    return {
      reply: {
        text: L(
          lang,
          "كل السياسات مكتوبة بكلام واضح في مكان واحد: الشحن والتوصيل، الاسترجاع والاستبدال، الخصوصية والكوكيز، وشروط البيع.",
          "All our policies are written in plain language in one place: shipping & delivery, returns & exchanges, privacy & cookies, and terms of sale."
        ),
        links: [{ label: L(lang, "السياسات", "Policies"), href: "/policies" }],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Fabric care / washing ────────────────────────────────────────────
  if (has(q, "اغسل", "الغسيل", "غسيل", "العنايه بالقطعه", "العناية بالقطعة", "عنايه", "wash", "washing", "laundry", "fabric care", "how to care", "care instructions")) {
    const matched = productMatches(q, products, categories)[0];
    const care = matched ? matched.care.ar || matched.care.en : "";
    return {
      reply: {
        text: L(
          lang,
          `عناية بسيطة: اغسل بماء بارد أو دافئ خفيف (٣٠–٤٠ درجة)، اقلب القطعة على الضهر، متستخدمش كلور، وجفف في الظل — والقطعة هتفضل شكلها ومرونتها.${matched ? ` تعليمات ${matched.name.ar} بالتفصيل: ${care}` : " تفاصيل كل قطعة موجودة في صفحة المنتج."}`,
          `Simple care: wash cold or lukewarm (30–40°C), inside out, no bleach, and dry in the shade — the piece keeps its shape and softness.${matched ? ` Full care for ${matched.name.en}: ${care}` : " Each product page lists its own details."}`
        ),
        links: matched ? [{ label: L(lang, `صفحة ${matched.name.ar}`, `View ${matched.name.en}`), href: `/product/${matched.slug}` }] : [{ label: L(lang, "شوف التشكيلة", "Shop the collection"), href: "/shop" }],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Store / location ──────────────────────────────────────────────────
  if (has(q, "فينكم", "عنوان", "محل", "الاستوديو فين", "مكانكم", "location", "address", "where are you", "store")) {
    return {
      reply: {
        text: L(
          lang,
          "TARVO علامة أونلاين مصرية — بنبيع من الموقع ده وبنشحن لكل محافظات مصر. لأي سؤال عن طلبك كلمنا واتساب في أي وقت.",
          "TARVO is an Egyptian online label — we sell here and ship all across Egypt. For anything about your order, WhatsApp us anytime."
        ),
        links: [whatsappLink(lang, ctx.whatsapp ?? BRAND.whatsapp)],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── New arrivals ──────────────────────────────────────────────────────
  if (has(q, "الجديد", "ايه الجديد", "إيه الجديد", "وريني الجديد", "وصل حديثا", "new arrivals", "show me new", "what's new", "latest", "the drop")) {
    const arrivalPool = ctx.prefs?.gender
      ? products.filter((p) => p.gender === ctx.prefs?.gender || p.gender === "unisex")
      : products;
    return {
      reply: {
        text: L(lang, "دي أحدث تشكيلة عندنا حاليًا — اختار اللي يعجبك:", "Here's our latest drop — pick what you like:"),
        products: (arrivalPool.length ? arrivalPool : products).slice(0, 6),
        links: [{ label: L(lang, "شوف التشكيلة كلها", "Shop the collection"), href: "/shop" }],
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Outfit suggestions ────────────────────────────────────────────────
  if (has(q, "طقم", "تنسيق", "تناسق", "اكمل الاطلاله", "أكمل الإطلالة", "outfit", "complete the look", "what goes with", "يمشي مع", "يتناسق")) {
    const base = products.find((p) => p.slug === "balanced-fit-hoodie") ?? products[0];
    const ids = base ? COMPLETE_LOOKS[base.id] ?? [] : [];
    const set = [base, ...ids.map((id) => products.find((p) => p.id === id))].filter(
      (p): p is Product => Boolean(p)
    );
    const total = set.reduce((s, p) => s + p.price, 0);
    return {
      reply: {
        text: L(
          lang,
          `طقم جاهز ومنسّق من عندنا: ${set.map((p) => p.name.ar).join(" + ")} — الإجمالي ${formatEGP(total, lang)} قبل الشحن. تقدر تضيف الطقم كله بزرار واحد تحت، أو تضيف قطعة قطعة على ذوقك.`,
          `A ready-made, styled set from us: ${set.map((p) => p.name.en).join(" + ")} — ${formatEGP(total, lang)} before shipping. Add the whole set with one tap below, or piece by piece.`
        ),
        products: set,
        addAll: true,
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // ── Style finder ──────────────────────────────────────────────────────
  if (has(q, "ستايلي", "الاقي ستايل", "ألاقي ستايل", "find my style", "my style", "محتار اشتري", "محتار اختار", "محتار أختار", "help me choose", "ساعدني اختار", "ساعدني أختار", "مش عارف اختار", "دورلي على حاجه", "دورلي على حاجة", "دور لي على", "find something", "show me something", "help me pick")) {
    if (ctx.prefs?.style) {
      const prefBold = ctx.prefs.style === "bold";
      const picks = prefBold ? [...products].reverse().slice(0, 3) : products.slice(0, 3);
      const list = picks.length ? picks : products.slice(0, 3);
      return {
        reply: {
          text: L(
            lang,
            prefBold
              ? "بما إنك بتحب القطع الجريئة اللي تلفت النظر، دي اختيارات على ذوقك:"
              : "بما إنك بتحب الستايل الهادي والبسيط، دي اختيارات على ذوقك:",
            prefBold
              ? "Since you like bold standout pieces, here are picks by your taste:"
              : "Since you like calm and minimal, here are picks by your taste:"
          ),
          products: list,
          links: [{ label: L(lang, "شوف التشكيلة كلها", "Shop the collection"), href: "/shop" }],
          suggestions: lang === "ar" ? ["ساعدني أختار طقم", "الشحن بكام؟", "عايز أتابع طلبي"] : ["Help me choose an outfit", "Shipping cost?", "Track my order"],
        },
        nextState: idle,
      };
    }
    return {
      reply: {
        text: L(
          lang,
          "ولا يهمك، خلينا نختار حاجة على ذوقك. بتحب الستايل الهادي والبسيط، ولا القطع الجريئة اللي تلفت النظر؟",
          "No worries — let's pick something by your taste. Do you lean calm and minimal, or bold pieces that stand out?"
        ),
        suggestions: lang === "ar" ? ["هادي وبسيط", "جريء ويلفت"] : ["Calm & minimal", "Bold & standout"],
      },
      nextState: { flow: "style_pref" },
    };
  }

  // ── Product-specific questions ────────────────────────────────────────
  let matches = productMatches(q, products, categories);
  const priceAskEarly = has(q, "بكام", "السعر", "بكم", "سعره", "price", "how much", "cost");
  const digitNums = (raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).match(/\d{2,6}/g) ?? []).map(Number);
  const budget =
    priceAskEarly || has(q, "ميزانية", "بحدود", "ارخص", "أرخص", "budget", "cheap", "under")
      ? digitNums.find((n) => n >= 50 && n <= 100000)
      : undefined;
  if (budget && matches.length) {
    const within = matches.filter((p) => p.price <= budget);
    if (within.length) {
      matches = within;
    } else {
      const near = matches[0];
      return {
        reply: {
          text: L(
            lang,
            `مفيش حاجة مطابقة أقل من ${formatEGP(budget, lang)}، بس أقرب حاجة للوصف ده ${near.name.ar} بسعر ${formatEGP(near.price, lang)}.`,
            `Nothing matching under ${formatEGP(budget, lang)} — the closest is ${near.name.en} at ${formatEGP(near.price, lang)}.`
          ),
          products: [near],
          links: [{ label: L(lang, `شوف ${near.name.ar}`, `View ${near.name.en}`), href: `/product/${near.slug}` }],
          suggestions: commonSuggestions(lang),
        },
        nextState: idle,
      };
    }
  }
  const first = matches[0];
  const priceAsk = has(q, "بكام", "السعر", "بكم", "سعره", "price", "how much", "cost");
  const stockAsk = has(q, "موجود", "متاح", "متوفر", "المخزون", "خلص", "نفد", "available", "in stock", "stock", "sold out");
  const fabricAsk = has(q, "خامه", "خامة", "قماش", "قطن", "صوف", "fabric", "material", "wash", "اغسل", "عنايه", "غسيل");
  const colorAsk = has(q, "لون", "الوان", "ألوان", "ألوانه", "color", "colour", "colors");

  if (first) {
    const name = lang === "ar" ? first.name.ar : first.name.en;
    const slug = first.slug;
    const links = [{ label: L(lang, `شوف ${name}`, `View ${name}`), href: `/product/${slug}` }];

    if (fabricAsk && !priceAsk) {
      return {
        reply: {
          text: L(
            lang,
            `${name} — الخامة: ${first.fabric.ar || first.fabric.en}. العناية: ${first.care.ar || first.care.en}`,
            `${name} — fabric: ${first.fabric.en || first.fabric.ar}. Care: ${first.care.en || first.care.ar}`
          ),
          links,
          suggestions: commonSuggestions(lang),
        },
        nextState: idle,
      };
    }

    if (stockAsk) {
      const color = findColorIn(q, first);
      const size = findSizeIn(q, first);
      if (color && size) {
        const st = stockOf(color, size);
        const cName = lang === "ar" ? color.name.ar : color.name.en;
        const text =
          st === undefined
            ? L(lang, `مقاس ${size} من ${name} (${cName}) متاح للطلب حاليًا. اطلبه من صفحة المنتج.`, `Size ${size} of ${name} (${cName}) is available to order. Get it on the product page.`)
            : st <= 0
              ? L(lang, `للأسف مقاس ${size} من ${name} (${cName}) خلص حاليًا. جرّب لون أو مقاس تاني، أو سيب رقمك في صفحة المنتج وهنبلّغك لما يرجع.`, `Sorry — size ${size} of ${name} (${cName}) is sold out right now. Try another colour or size, or leave your number on the product page and we'll notify you when it's back.`)
              : st <= 3
                ? L(lang, `باقي ${st} بس من مقاس ${size} في ${name} (${cName}) — اطلبه بسرعة قبل ما يخلص.`, `Only ${st} left of size ${size} in ${name} (${cName}) — order soon before it sells out.`)
                : L(lang, `مقاس ${size} من ${name} (${cName}) متوفر.`, `Size ${size} of ${name} (${cName}) is in stock.`);
        return { reply: { text, links, suggestions: commonSuggestions(lang) }, nextState: idle };
      }
      if (size) {
        // any colour with that size available?
        const avail = first.colors.filter((c) => {
          const st = stockOf(c, size);
          return st === undefined || st > 0;
        });
        const text = avail.length
          ? L(lang, `مقاس ${size} متوفر في ${name} بألوان: ${avail.map((c) => (lang === "ar" ? c.name.ar : c.name.en)).join(lang === "ar" ? "، " : ", ")}.`, `Size ${size} is available in ${name} in: ${avail.map((c) => (lang === "ar" ? c.name.ar : c.name.en)).join(", ")}.`)
          : L(lang, `مقاس ${size} خلص في ${name} حاليًا بكل الألوان. سيب رقمك في صفحة المنتج وهنبلّغك لما يرجع.`, `Size ${size} is currently sold out in ${name} in every colour. Leave your number on the product page and we'll notify you when it's back.`);
        return { reply: { text, links, suggestions: commonSuggestions(lang) }, nextState: idle };
      }
      // generic availability for the piece
      const tracked = first.colors.some((c) => c.stock);
      const text = tracked
        ? L(lang, `${name} متوفر بألوان ${first.colors.map((c) => (lang === "ar" ? c.name.ar : c.name.en)).join(lang === "ar" ? "، " : ", ")} — الكمية بتختلف على حسب اللون والمقاس، شوف صفحة المنتج للمقاس اللي يعجبك.`, `${name} comes in ${first.colors.map((c) => (lang === "ar" ? c.name.ar : c.name.en)).join(", ")} — stock varies by colour and size; check the product page for your size.`)
        : L(lang, `${name} متاح للطلب.`, `${name} is available to order.`);
      return { reply: { text, links, suggestions: commonSuggestions(lang) }, nextState: idle };
    }

    if (colorAsk) {
      const color = findColorIn(q, first);
      if (color) {
        const cName = lang === "ar" ? color.name.ar : color.name.en;
        const sizesLeft = first.sizes.filter((s) => {
          const st = stockOf(color, s);
          return st === undefined || st > 0;
        });
        return {
          reply: {
            text: sizesLeft.length
              ? L(lang, `أيوه، ${name} متوفر بلون ${cName} بمقاسات: ${sizesLeft.join(lang === "ar" ? "، " : ", ")}.`, `Yes — ${name} is available in ${cName} in sizes: ${sizesLeft.join(", ")}.`)
              : L(lang, `اللون ${cName} من ${name} خلص حاليًا بكل المقاسات.`, `${cName} in ${name} is currently sold out in all sizes.`),
            links,
            suggestions: commonSuggestions(lang),
          },
          nextState: idle,
        };
      }
      return {
        reply: {
          text: L(lang, `${name} متوفر بألوان: ${first.colors.map((c) => (lang === "ar" ? c.name.ar : c.name.en)).join(lang === "ar" ? "، " : ", ")}.`, `${name} comes in: ${first.colors.map((c) => (lang === "ar" ? c.name.ar : c.name.en)).join(", ")}.`),
          links,
          suggestions: commonSuggestions(lang),
        },
        nextState: idle,
      };
    }

    if (priceAsk || matches.length === 1) {
      const compare = first.compareAt
        ? L(lang, ` (قبل الخصم ${formatEGP(first.compareAt, lang)})`, ` (was ${formatEGP(first.compareAt, lang)})`)
        : "";
      const sizes = first.sizes.join(lang === "ar" ? "، " : ", ");
      return {
        reply: {
          text: L(
            lang,
            `${name} سعره ${formatEGP(first.price, lang)}${compare}. متوفر بألوان ${first.colors.map((c) => c.name.ar).join("، ")} ومقاسات ${sizes}.`,
            `${name} is ${formatEGP(first.price, lang)}${compare}. Colours: ${first.colors.map((c) => c.name.en).join(", ")}. Sizes: ${sizes}.`
          ),
          products: [first],
          links,
          suggestions: lang === "ar" ? ["الشحن بكام؟", "مقاسي كام؟", "عايز أتابع طلبي"] : ["Shipping cost?", "What size am I?", "Track my order"],
        },
        nextState: idle,
      };
    }

    // Multiple matches, no specific question type
    return {
      reply: {
        text: L(lang, "لقيت دي ليك:", "Here are matches:") + "\n" + matches.map((p) => productSummaryLine(p, lang)).join("\n"),
        products: matches,
        links: matches.map((p) => ({
          label: lang === "ar" ? p.name.ar : p.name.en,
          href: `/product/${p.slug}`,
        })),
        suggestions: commonSuggestions(lang),
      },
      nextState: idle,
    };
  }

  // Bare height + weight (e.g. "١٧٥ و٨٠") without an earlier size question:
  // route it into the size flow instead of the generic fallback.
  {
    const nums = (raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).match(/\d{2,3}/g) ?? []).map(Number);
    const h = nums.find((n) => n >= 120 && n <= 220);
    const w = nums.find((n) => n >= 30 && n <= 200 && n !== h);
    if (h && w) return answerQuestion(raw, ctx, { flow: "size_numbers", heightCm: h });
  }

  // ── Fallback ──────────────────────────────────────────────────────────
  return {
    reply: {
      text: L(
        lang,
        "مش متأكد إني فهمت قصدك بالظبط، ومش حابب أقول معلومة غلط. اسألني عن سعر منتج أو مقاسك أو الشحن أو تتبع طلبك — أو كلمنا على واتساب وحد من الفريق يرد عليك.",
        "I'm not sure I understood exactly, and I don't want to give you wrong info. Ask me about a price, your size, shipping, or tracking — or WhatsApp us and a person will help."
      ),
      links: [whatsappLink(lang, ctx.whatsapp ?? BRAND.whatsapp)],
      suggestions: commonSuggestions(lang),
    },
    nextState: idle,
  };
}
