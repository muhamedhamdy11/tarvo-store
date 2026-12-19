export type Bi = { en: string; ar: string };

export type ColorOption = { name: Bi; hex: string; ring?: string; stock?: Record<string, number> };

/** How many photos the dashboard allows per colour. */
export const MAX_COLOR_PHOTOS = 2;

export type Product = {
  id: string;
  slug: string;
  name: Bi;
  subtitle: Bi;
  price: number;
  costPrice?: number;
  compareAt?: number;
  category: string;
  gender: "men" | "women" | "unisex";
  colors: ColorOption[];
  /** Up to MAX_COLOR_PHOTOS photos per colour, aligned with colors by index.
   *  The first photo is the one shown when the colour is selected. */
  colorGalleries?: string[][];
  /** Legacy single-photo-per-colour field (still read as a fallback). */
  colorImages?: string[];
  sizes: string[];
  image: string;
  imageAlt: Bi;
  badge?: Bi;
  story: Bi;
  fit: Bi;
  modelFit?: Bi;
  hidden?: boolean;
  soldOutSizes?: string[];
  fabric: Bi;
  care: Bi;
  details: Bi[];
  drop: string;
};

/** Photos for one colour: gallery → legacy single → main image / colour file. */
export function colorPhotos(product: Product, index: number): string[] {
  const gallery = (product.colorGalleries?.[index] ?? [])
    .filter(Boolean)
    .slice(0, MAX_COLOR_PHOTOS);
  if (gallery.length) return gallery;

  const single = product.colorImages?.[index];
  if (single) return [single];

  return [
    index === 0
      ? product.image
      : `/media/colors/${product.id}-${index}.jpg`,
  ];
}

/**
 * Placeholder photography lives in /public/media. Swap these files (same names,
 * same 4:5 ratio) for the real TARVO shoot when it's ready — no code changes.
 */
const img = (name: string) => `/media/${name}.jpg`;

export const BRAND = {
  name: "TARVO",
  tagline: { en: "Wear your everyday.", ar: "البس كل يوم." } as Bi,
  drop: "DROP 001",
  city: { en: "Cairo, Egypt", ar: "القاهرة، مصر" } as Bi,
  instagram: "tarvo_eg",
  whatsapp: "201104436579",
  facebook: "61597059797998",
  shippingFlat: 60,
  codFee: 25,
  /** Fee for a second (or later) exchange — the owner sets this in the dashboard. */
  exchangeFee: 75,
};

/** Egyptian mobile number formatted for display (010 4436 6579). */
export function formatWhatsappDisplay(raw: string) {
  const digits = raw.replace(/\D/g, "");
  const national = digits.startsWith("20") ? `0${digits.slice(2)}` : digits;
  return national.length === 11
    ? `${national.slice(0, 4)} ${national.slice(4, 7)} ${national.slice(7)}`
    : national;
}

export const WHATSAPP_URL = `https://wa.me/${(
  process.env.NEXT_PUBLIC_WHATSAPP || BRAND.whatsapp
).replace(/\D/g, "")}`;

export const FACEBOOK_URL = `https://www.facebook.com/${(
  process.env.NEXT_PUBLIC_FACEBOOK || BRAND.facebook
)
  .replace(/^https?:\/\/(www\.)?facebook\.com\//, "")
  .replace(/\/$/, "")}`;

export const INSTAGRAM_URL = `https://www.instagram.com/${(
  process.env.NEXT_PUBLIC_INSTAGRAM || BRAND.instagram
)
  .replace(/^https?:\/\/(www\.)?instagram\.com\//, "")
  .replace(/\/$/, "")}`;

/** Dashboard-editable store settings (stored inside the catalog state). */
export type StoreSettings = {
  shippingFlat: number;
  codFee: number;
  /** Charged for a second exchange; the first one is always free. */
  exchangeFee: number;
  whatsapp?: string;
  instagram?: string;
  facebook?: string;
  texts?: { ar?: Record<string, string>; en?: Record<string, string> };
  sizeGuide?: {
    tops?: Array<{ size: string; chest: string; length: string }>;
    bottoms?: Array<{ size: string; waist: string; inseam: string; hip?: string }>;
  };
  homeImages?: {
    heroSlides?: string[];
    collections?: string[];
    lookbook?: string[];
  };
  policies?: Partial<
    Record<
      string,
      {
        intro?: { ar: string; en: string };
        sections?: Array<{
          title: { ar: string; en: string };
          body: Array<{ ar: string; en: string }>;
          points?: Array<{ ar: string; en: string }>;
        }>;
      }
    >
  >;
  faq?: Array<{ q: { ar: string; en: string }; a: { ar: string; en: string } }>;
  materials?: Array<{ name: { ar: string; en: string }; spec: string; hex: string }>;
  /** Outgoing automation webhook (owner-provided URL, e.g. Make/n8n). */
  automationWebhookUrl?: string;
  automationWebhookSecret?: string;
  /** Optional manual wallet transfer (backup to cash on delivery). */
  walletEnabled?: boolean;
  walletNumber?: string;
  walletName?: string;
  /** Order-protection rules (blacklist, COD caps, repeat detection). */
  protection?: ProtectionConfig;
  /** Where the daily digest email goes (falls back to ORDER_NOTIFY_EMAIL). */
  digestEmail?: string;
};

export type ProtectionConfig = {
  enabled: boolean;
  /** Max COD order total for a customer with no previous orders. 0 = off. */
  firstOrderCodCap: number;
  /** COD orders at or above this total are flagged for a quick call. 0 = off. */
  highValueCod: number;
  repeatWindowDays: number;
  repeatThreshold: number;
  /** Normalised phones / lowercased emails — orders from these are refused. */
  blacklist: string[];
};

export const DEFAULT_PROTECTION: ProtectionConfig = {
  enabled: true,
  firstOrderCodCap: 2500,
  highValueCod: 4000,
  repeatWindowDays: 7,
  repeatThreshold: 3,
  blacklist: [],
};

export const DEFAULT_SETTINGS: StoreSettings = {
  shippingFlat: BRAND.shippingFlat,
  codFee: BRAND.codFee,
  exchangeFee: BRAND.exchangeFee,
};

/** i18n keys the dashboard may override (announcement bar + homepage). */
export const EDITABLE_TEXT_KEYS = [
  "home.barShip",
  "home.returns14",
  "home.trusted",
  "home.kicker",
  "home.line1",
  "home.line2",
  "home.lead",
  "home.cta",
  "home.cta2",
  "home.heroSub",
  "collections.title",
  "collections.copy",
  "home.editTitle",
  "home.editCopy",
  "home.lookTitle",
  "home.standardTitle",
  "home.standardCopy",
  "home.setTitle",
  "home.setCopy",
  "home.newsTitle",
  "home.newsCopy",
  "shop.copy",
  "footer.note",
] as const;

/**
 * Resolve social links with dashboard-settings priority:
 * settings → env override → brand constants.
 */
export function resolveSocialLinks(settings?: Partial<StoreSettings> | null) {
  const whatsappDigits = (
    settings?.whatsapp ||
    process.env.NEXT_PUBLIC_WHATSAPP ||
    BRAND.whatsapp
  ).replace(/\D/g, "");
  const igHandle = (
    settings?.instagram ||
    process.env.NEXT_PUBLIC_INSTAGRAM ||
    BRAND.instagram
  )
    .replace(/^https?:\/\/(www\.)?instagram\.com\//, "")
    .replace(/^@+/, "")
    .replace(/\/$/, "");
  const fbId = (
    settings?.facebook ||
    process.env.NEXT_PUBLIC_FACEBOOK ||
    BRAND.facebook
  )
    .replace(/^https?:\/\/(www\.)?facebook\.com\//, "")
    .replace(/\/$/, "");
  return {
    whatsappDigits,
    whatsappLabel: formatWhatsappDisplay(whatsappDigits),
    whatsappUrl: `https://wa.me/${whatsappDigits}`,
    instagramUrl: `https://www.instagram.com/${igHandle}`,
    instagramLabel: `@${igHandle}`,
    facebookUrl: `https://www.facebook.com/${fbId}`,
  };
}

/** Placeholder hero photograph — replace /public/media/hero-editorial.jpg. */
export const HERO_IMAGE = "/media/hero-editorial.jpg";
export const HERO_IMAGE_ALT: Bi = {
  en: "Model in a sand overshirt against a sunlit bone wall",
  ar: "موديل لابس أوفرشيرت قطن بيج أمام جدار فاتح في الشمس",
};

export const PRODUCTS: Product[] = [
  {
    id: "tee-01",
    slug: "the-heavy-tee",
    name: { en: "The Heavy Tee", ar: "تيشيرت قطن ثقيل بياقة مستديرة" },
    subtitle: { en: "Bone jersey", ar: "جيرسي قطن أوف وايت" },
    price: 690,
    category: "tops",
    gender: "unisex",
    colors: [
      { name: { en: "Bone", ar: "أوف وايت" }, hex: "#ece5d9" },
      { name: { en: "Ink", ar: "أسود" }, hex: "#111112" },
      { name: { en: "Sand", ar: "بيج" }, hex: "#cbb08d" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: img("p-tee"),
    imageAlt: { en: "Heavy bone t-shirt on a bone backdrop", ar: "تيشيرت قطن ثقيل أوف وايت على خلفية بيج فاتحة" },
    badge: { en: "Everyday", ar: "كل يوم" },
    story: {
      en: "A tee with weight and presence. Dense compact jersey that holds its shape, a collar that doesn't roll, and a boxy body that falls exactly where it should.",
      ar: "تيشيرت له وزن وحضور. جيرسي مضغوط بيحافظ على شكله، وياقة مش بتلتوي، وقصّة واسعة بتقع مظبوط.",
    },
    fit: { en: "Boxy true-to-size fit. Take one up for oversized.", ar: "قصّة واسعة على المقاس. اطلب مقاسًا أكبر لمظهر أوسع." },
    modelFit: { en: "is 178 cm and wears M", ar: "طوله ١٧٨ سم ولابس M" },
    fabric: { en: "100% combed Egyptian cotton · 260 gsm", ar: "قطن مصري ممشط ١٠٠٪ · ٢٦٠ جرام" },
    care: { en: "Machine wash cold. Do not tumble dry.", ar: "غسيل آلي بارد. ممنوع النشّاف." },
    details: [
      { en: "Double-needle hem", ar: "خياطة مزدوجة الإبرة" },
      { en: "Ribbed 2×1 collar", ar: "ياقة مضلعة ٢×١" },
      { en: "Pre-shrunk, garment dyed", ar: "ضد الانكماش، ومصبوغ كقطعة كاملة" },
    ],
    drop: "001",
  },
  {
    id: "ovs-01",
    slug: "the-everyday-overshirt",
    name: { en: "The Everyday Overshirt", ar: "أوفرشيرت قطن بأزرار أمامية" },
    subtitle: { en: "Sand twill", ar: "قطن بيج" },
    price: 2100,
    category: "outerwear",
    gender: "unisex",
    colors: [
      { name: { en: "Sand", ar: "بيج" }, hex: "#c9ad8b" },
      { name: { en: "Bone", ar: "أوف وايت" }, hex: "#e9e2d6" },
      { name: { en: "Charcoal", ar: "رمادي غامق" }, hex: "#2b2a28" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: img("p-overshirt"),
    imageAlt: { en: "Sand overshirt on a bone backdrop", ar: "أوفرشيرت قطن بيج على خلفية فاتحة" },
    badge: { en: "The one", ar: "القطعة الأهم" },
    story: {
      en: "The piece the whole drop was built around. Cut from a dry, structured cotton twill that softens with every wear — thrown over a tee in the morning, buttoned up for the evening.",
      ar: "القطعة الأساسية في التشكيلة دي. من قطن متين بيلين مع كل لبسة — البسه فوق التيشيرت الصبح، واقفله بالليل.",
    },
    fit: { en: "Relaxed, drop shoulder. Take your usual size — go up for a more oversized look.", ar: "قصة واسعة وكتف منزّل. خد مقاسك العادي — والأكبر لو عايز شكل أوسع." },
    modelFit: { en: "is 180 cm and wears M", ar: "طوله ١٨٠ سم ولابس M" },
    fabric: { en: "100% long-staple Egyptian cotton twill · 240 gsm", ar: "قطن مصري ١٠٠٪ · ٢٤٠ جرام" },
    care: { en: "Cold wash, inside out. Line dry in shade. Warm iron.", ar: "غسيل بارد على الوش التاني. نشّر في الظل. كوي بحرارة متوسطة." },
    details: [
      { en: "Corozo buttons, matte finish", ar: "أزرار كوروزو بملمس مطفي" },
      { en: "Two chest pockets with hidden stitch", ar: "جيبتين على الصدر بخياطة مخفية" },
      { en: "Reinforced side vents", ar: "فتحات جانبية مقواة" },
    ],
    drop: "001",
  },
  {
    id: "trs-01",
    slug: "the-wide-trouser",
    name: { en: "The Wide Trouser", ar: "بنطلون صوف واسع بخصر عالٍ" },
    subtitle: { en: "Charcoal wool", ar: "صوف رمادي غامق" },
    price: 1450,
    category: "bottoms",
    gender: "unisex",
    colors: [
      { name: { en: "Charcoal", ar: "رمادي غامق" }, hex: "#26262a" },
      { name: { en: "Sand", ar: "بيج" }, hex: "#c2a37f" },
    ],
    sizes: ["28", "30", "32", "34", "36", "38"],
    image: img("p-trouser"),
    imageAlt: { en: "Charcoal wide-leg trousers", ar: "بنطلون واسع رمادي غامق" },
    badge: { en: "New", ar: "جديد" },
    story: {
      en: "A clean, single-pleat trouser with a fluid drape. High enough to sit right, wide enough to move — the quiet backbone of every look in this drop.",
      ar: "بنطلون بكسر واحد وقصة سايلة. خصر عالٍ ورجل واسعة تمنحك حرية الحركة — القطعة الأساسية الهادئة في كل إطلالة.",
    },
    fit: {
      en: "High rise, wide leg. Full length 104 cm (outseam).",
      ar: "وسط عالي ورجل واسعة. الطول الكلي ١٠٤ سم (من الخصر لأسفل الرجل).",
    },
    modelFit: { en: "is 180 cm and wears 32", ar: "طوله ١٨٠ سم ولابس ٣٢" },
    fabric: { en: "68% wool, 30% polyester, 2% elastane", ar: "٦٨٪ صوف، ٣٠٪ بوليستر، ٢٪ إيلاستين" },
    care: { en: "Dry clean only. Steam to refresh.", ar: "تنظيف جاف فقط. بخّر للتجديد." },
    details: [
      { en: "Single front pleat", ar: "كسر أمامي واحد" },
      { en: "Hidden hook closure", ar: "إغلاق خطّاف مخفي" },
      { en: "Half-lined waistband", ar: "حزام مبطن نصفياً" },
    ],
    drop: "001",
  },
  {
    id: "cot-01",
    slug: "the-long-coat",
    name: { en: "The Long Coat", ar: "معطف نسائي صوف طويل بياقة كلاسيكية" },
    subtitle: { en: "Camel wool", ar: "صوف بني فاتح" },
    price: 3200,
    category: "outerwear",
    gender: "women",
    colors: [
      { name: { en: "Camel", ar: "بني فاتح" }, hex: "#b99168" },
      { name: { en: "Ink", ar: "أسود" }, hex: "#131315" },
    ],
    sizes: ["XS", "S", "M", "L", "XL"],
    image: img("p-coat"),
    imageAlt: { en: "Long camel wool coat", ar: "معطف صوف بني فاتح طويل" },
    badge: { en: "Limited", ar: "محدود" },
    story: {
      en: "Cut long and straight, with a shoulder that means business. A coat you keep for a decade — and the reason winter becomes something to look forward to.",
      ar: "مقصوص طويل ومستقيم، بكتف مشدود ومظبوط. معطف هتفضل تحبه سنين — وهيبقى سبب تستنى الشتاء.",
    },
    fit: { en: "Straight, slightly oversized. Falls below the knee.", ar: "مستقيم وأوفرسايز شوية. بيوصل تحت الركبة." },
    modelFit: { en: "is 172 cm and wears S", ar: "طولها ١٧٢ سم ولابسة S" },
    fabric: { en: "80% wool, 20% recycled poly · fully lined", ar: "٨٠٪ صوف، ٢٠٪ بوليستر معاد تدويره · مبطن بالكامل" },
    care: { en: "Dry clean only.", ar: "تنظيف جاف فقط." },
    details: [
      { en: "Notch lapel, hand-finished", ar: "ياقة كلاسيكية بتشطيب يدوي" },
      { en: "Horn buttons", ar: "أزرار قرن طبيعي" },
      { en: "Interior welt pocket", ar: "جيب داخلي مخفي" },
    ],
    drop: "001",
  },
  {
    id: "knt-01",
    slug: "the-ribbed-knit",
    name: { en: "The Ribbed Knit", ar: "تريكو نسائي مضلع بياقة عالية" },
    subtitle: { en: "Cream merino", ar: "صوف ميرينو كريمي" },
    price: 1250,
    category: "tops",
    gender: "women",
    colors: [
      { name: { en: "Cream", ar: "كريمي" }, hex: "#e7ddcc" },
      { name: { en: "Ink", ar: "أسود" }, hex: "#141416" },
    ],
    sizes: ["XS", "S", "M", "L", "XL"],
    image: img("p-knit"),
    imageAlt: { en: "Cream ribbed merino knit", ar: "تريكو ميرينو مضلع كريمي" },
    story: {
      en: "Fine-gauge merino with a soft roll neck. Light enough to layer, warm enough to matter — and soft enough to sleep in, though we wouldn't recommend it.",
      ar: "ميرينو رفيع برقبة ناعمة. خفيف ينفع للطبقات، ودافئ بجد — وناعم لدرجة إنك هتفكر تنام فيه، بس مش بننصحك.",
    },
    fit: { en: "Slim, slightly cropped at the waist.", ar: "ضيقة وقصيرة شوية عند الوسط." },
    modelFit: { en: "is 170 cm and wears S", ar: "طولها ١٧٠ سم ولابسة S" },
    fabric: { en: "100% extra-fine merino wool · 12 gg", ar: "صوف ميرينو فاخر ١٠٠٪ · ١٢ جيج" },
    care: { en: "Hand wash cold. Dry flat.", ar: "غسيل يدوي بارد. نشّر مسطح." },
    details: [
      { en: "Fully fashioned seams", ar: "خياطة مشغولة بالكامل" },
      { en: "Roll neck, 2×2 rib", ar: "رقبة ملفوفة، تضليع ٢×٢" },
      { en: "Mulesing-free yarn", ar: "صوف من مصادر مسؤولة" },
    ],
    drop: "001",
  },
  {
    id: "tote-01",
    slug: "the-everyday-tote",
    name: { en: "The Everyday Tote", ar: "شنطة توت كانفاس بمقابض جلد طبيعي" },
    subtitle: { en: "Natural canvas", ar: "كانفاس طبيعي" },
    price: 550,
    category: "accessories",
    gender: "unisex",
    colors: [{ name: { en: "Natural", ar: "طبيعي" }, hex: "#d6c6ab" }],
    sizes: ["One size"],
    image: img("p-tote"),
    imageAlt: { en: "Natural canvas tote with leather handles", ar: "شنطة كانفاس طبيعية بمقابض جلد" },
    story: {
      en: "A tote that carries a laptop, a change of clothes and the rest of your day without complaining. Heavy canvas, vegetable-tanned leather handles, zero logos.",
      ar: "شنطة شايلة لابتوب ولبس إضافي وكل حاجات يومك من غير ما تتعب. قماش متين، ومقابض جلد مدبوغ نباتيًا، ومن غير أي شعارات.",
    },
    fit: { en: "38 × 42 cm · 12 cm gusset", ar: "٣٨ × ٤٢ سم · قاعدة ١٢ سم" },
    fabric: { en: "18 oz cotton canvas · vegetable-tanned leather", ar: "كانفاس قطن ١٨ أونصة · جلد مدبوغ نباتي" },
    care: { en: "Spot clean. Condition leather yearly.", ar: "تنظيف موضعي. استخدم مرطب الجلد مرة كل سنة." },
    details: [
      { en: "Interior zip pocket", ar: "جيب داخلي بسحاب" },
      { en: "Fits a 16\" laptop", ar: "بياخد لابتوب ١٦ بوصة" },
      { en: "Hand-finished edges", ar: "حواف مشغولة يدوياً" },
    ],
    drop: "001",
  },
];

export const SIZES_GUIDE = {
  tops: [
    { size: "XS", chest: "84–88", length: "66" },
    { size: "S", chest: "89–94", length: "68" },
    { size: "M", chest: "95–100", length: "70" },
    { size: "L", chest: "101–108", length: "72" },
    { size: "XL", chest: "109–116", length: "74" },
    { size: "XXL", chest: "117–124", length: "76" },
  ],
  bottoms: [
    { size: "28", waist: "71–73", inseam: "78" },
    { size: "30", waist: "76–78", inseam: "79" },
    { size: "32", waist: "81–83", inseam: "80" },
    { size: "34", waist: "86–88", inseam: "81" },
    { size: "36", waist: "91–93", inseam: "82" },
    { size: "38", waist: "96–98", inseam: "83" },
  ],
};

export const LOOKBOOK = [
  {
    id: "lk-1",
    image: img("look-01"),
    kicker: { en: "Look 01 — Women", ar: "لوك ٠١ — نسائي" },
    title: { en: "Elegance,\non your terms.", ar: "أناقة،\nعلى طريقتك." },
    copy: {
      en: "Tailoring softened for the everyday. Bone on sand, gold hour light.",
      ar: "خياطة ناعمة لليوميات — أوف وايت على بيج في ضوء الغروب.",
    },
    href: "/product/the-long-coat",
  },
  {
    id: "lk-2",
    image: img("p-overshirt"),
    kicker: { en: "Look 02 — Men", ar: "لوك ٠٢ — رجالي" },
    title: { en: "Modern style.\nTimeless attitude.", ar: "أسلوب عصري.\nوحضور ثابت." },
    copy: {
      en: "Structured layers, easy proportions. Built to be worn, not preserved.",
      ar: "طبقات متناسقة وقصّات مريحة — معمولة تلبسها كل يوم.",
    },
    href: "/product/the-everyday-overshirt",
  },
  {
    id: "lk-3",
    image: img("p-knit"),
    kicker: { en: "The making", ar: "التصنيع" },
    title: { en: "Materials\nthat age well.", ar: "خامات تعيش\nمعك طويلًا." },
    copy: {
      en: "Long-staple cotton, extra-fine merino, vegetable-tanned leather. Sourced close to home.",
      ar: "قطن طويل التيلة، وصوف ميرينو فاخر، وجلد مدبوغ نباتيًا — من مصادر قريبة منّا.",
    },
    href: "/product/the-ribbed-knit",
  },
];

export const CATEGORIES: CategoryDef[] = [
  { key: "all", label: { en: "All pieces", ar: "كل القطع" } },
  { key: "outerwear", label: { en: "Outerwear", ar: "ملابس خارجية" } },
  { key: "tops", label: { en: "Tops", ar: "ملابس علوية" } },
  { key: "bottoms", label: { en: "Bottoms", ar: "ملابس سفلية" } },
  { key: "accessories", label: { en: "Accessories", ar: "إكسسوارات" } },
];

/** Storefront categories managed from the admin catalog dashboard. */
export type CategoryDef = { key: string; label: Bi; hidden?: boolean };

/** Discount codes managed from the admin catalog dashboard.
 *  Exactly one of `percent` (1–90) or `amount` (fixed EGP off) applies;
 *  when both are present `amount` wins. */
export type PromoDef = {
  code: string;
  percent?: number;
  amount?: number;
  minItems?: number;
  active: boolean;
  expiresAt?: string;
  maxUses?: number;
  usedCount?: number;
};

/** EGP discount a promo gives on a subtotal — shared by cart and server
 *  so the on-screen total and the charged total always match. */
export function promoAmount(rule: PromoDef, subtotal: number): number {
  if (rule.amount && rule.amount > 0) return Math.min(rule.amount, subtotal);
  if (rule.percent) return Math.round((subtotal * rule.percent) / 100);
  return 0;
}

export const DEFAULT_PROMOS: PromoDef[] = [
  { code: "FIRSTTIME", percent: 15, active: true },
  { code: "TARVO10", percent: 10, active: true },
  { code: "SET15", percent: 15, minItems: 3, active: true },
];

export function getProduct(slug: string) {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function productById(id: string) {
  return PRODUCTS.find((p) => p.id === id);
}

/** Curated pairings for the "Complete the look" rail on each product page. */
export const COMPLETE_LOOKS: Record<string, string[]> = {
  "ovs-01": ["tee-01", "trs-01", "tote-01"],
  "tee-01": ["ovs-01", "trs-01"],
  "trs-01": ["tee-01", "ovs-01", "tote-01"],
  "cot-01": ["knt-01", "trs-01", "tote-01"],
  "knt-01": ["cot-01", "trs-01", "tote-01"],
  "tote-01": ["ovs-01", "tee-01"],
};

export function completeLookFor(product: Product): Product[] {
  const ids = COMPLETE_LOOKS[product.id];
  if (ids) {
    return ids.map(productById).filter((p): p is Product => Boolean(p));
  }
  return PRODUCTS.filter(
    (p) => p.id !== product.id && p.category !== product.category
  ).slice(0, 3);
}

/** Middle size — the default when a piece is added from a look rail. */
export function recommendedSize(product: Product): string {
  return (
    product.sizes[Math.floor((product.sizes.length - 1) / 2)] ?? product.sizes[0]
  );
}

/** First size that is not sold out (falls back to the first size). */
export function availableSize(product: Product): string {
  const firstStock = product.colors[0]?.stock;
  return (
    product.sizes.find(
      (s) => !product.soldOutSizes?.includes(s) && firstStock?.[s] !== 0
    ) ?? product.sizes[0]
  );
}

/** Tracked stock for a colour+size, or undefined when not tracked. */
export function stockOf(
  color: ColorOption | undefined,
  size: string
): number | undefined {
  if (!color?.stock || !(size in color.stock)) return undefined;
  return color.stock[size];
}

export type StockAdjustmentItem = {
  id: string;
  size: string;
  colorEn: string;
  colorHex?: string;
  qty: number;
};

/**
 * Reserve (−1) or restore (+1) tracked stock for order items.
 * Untracked colours/sizes are left untouched. Pure: returns a new array
 * only when something actually changed.
 */
export function adjustProductStock(
  products: Product[],
  items: StockAdjustmentItem[],
  direction: 1 | -1
): { products: Product[]; changed: boolean } {
  const totals = new Map<string, number>();
  for (const item of items) {
    const qty = Math.floor(Number(item.qty));
    if (!item.id || !item.size || !Number.isFinite(qty) || qty <= 0) continue;
    const key = `${item.id}|${item.colorEn}|${item.colorHex ?? ""}|${item.size}`;
    totals.set(key, (totals.get(key) ?? 0) + qty);
  }
  if (totals.size === 0) return { products, changed: false };

  let changed = false;
  const next = products.map((p) => {
    let nextColors = p.colors;
    p.colors.forEach((color, ci) => {
      for (const [key, qty] of totals) {
        const [pid, colorEn, colorHex, size] = key.split("|");
        if (pid !== p.id || !size) continue;
        const matches =
          color.name.en === colorEn ||
          (!!colorHex && color.hex.toLowerCase() === colorHex.toLowerCase());
        if (!matches) continue;
        const current = color.stock?.[size];
        if (typeof current !== "number" || !Number.isFinite(current)) continue;
        const value =
          direction === -1
            ? Math.max(0, current - qty)
            : Math.min(9999, current + qty);
        if (value === current) continue;
        if (nextColors === p.colors) nextColors = [...p.colors];
        const prev = nextColors[ci];
        nextColors[ci] = {
          ...prev,
          stock: { ...(prev.stock ?? {}), [size]: value },
        };
        changed = true;
      }
    });
    return nextColors === p.colors ? p : { ...p, colors: nextColors };
  });
  return changed ? { products: next, changed: true } : { products, changed: false };
}

export type LowStockEntry = {
  color: Bi;
  hex: string;
  size: string;
  qty: number;
};

/** Tracked colour/size entries at or below the threshold (default 3). */
export function lowStockEntries(
  product: Product,
  threshold = 3
): LowStockEntry[] {
  const out: LowStockEntry[] = [];
  for (const color of product.colors) {
    if (!color.stock) continue;
    for (const size of product.sizes) {
      const qty = color.stock[size];
      if (qty !== undefined && qty <= threshold) {
        out.push({ color: color.name, hex: color.hex, size, qty });
      }
    }
  }
  return out;
}
