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

/** Placeholder hero photograph — replace /public/media/hero-lineup.jpg. */
export const HERO_IMAGE = "/media/hero-lineup.jpg";
export const HERO_IMAGE_ALT: Bi = {
  en: "TARVO Collection 001 lineup on models",
  ar: "تشكيلة TARVO ٠٠١ على الموديلز",
};

export const PRODUCTS: Product[] = [
  {
    id: "hd-01",
    slug: "oversized-hoodie",
    name: { en: "Oversized Hoodie", ar: "هودي أوفرسايز للجنسين" },
    subtitle: { en: "320 gsm fleece", ar: "فليس قطن ٣٢٠ جرام" },
    price: 1250,
    category: "tops",
    gender: "men",
    colors: [
      { name: { en: "Black", ar: "أسود" }, hex: "#121214" },
      { name: { en: "Grey Melange", ar: "رمادي ميلانج" }, hex: "#b7b5b0" },
      { name: { en: "Cream", ar: "كريمي" }, hex: "#e8e1d3" },
    ],
    colorGalleries: [
      ["/media/colors/hd-01-0.jpg"],
      ["/media/colors/hd-01-1.jpg"],
      ["/media/colors/hd-01-2.jpg"],
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: img("p-hoodie"),
    imageAlt: {
      en: "Black TARVO hoodie on a hanger against a warm studio wall",
      ar: "هودي TARVO أسود معلّق على شماعة على حيطة استوديو دافئة",
    },
    badge: { en: "The one", ar: "القطعة الأساسية" },
    story: {
      en: "The piece the collection is built around. Heavy brushed fleece, a double-layer hood and a body that holds its shape wash after wash.",
      ar: "القطعة اللي الكولكشن كله اتبنى حواليها. فليس قطن ثقيل مدبّر، قبعة بطبقتين، وجسم بيحافظ على شكله غسلة ورا غسلة.",
    },
    fit: {
      en: "Oversized unisex fit. Take your usual size, or one down for a closer fit.",
      ar: "قصّة أوفرسايز يونيسكس. خد مقاسك المعتاد، أو مقاس أقل لو عايز شكل أقرب للجسم.",
    },
    modelFit: { en: "is 180 cm and wears M", ar: "طوله ١٨٠ سم ولابس M" },
    fabric: { en: "100% cotton brushed fleece · 320 gsm", ar: "فليس قطن مدبّر ١٠٠٪ · ٣٢٠ جرام" },
    care: {
      en: "Cold wash inside out. Do not tumble dry. Low iron.",
      ar: "غسيل بارد على الوش التاني. ممنوع النشّاف. كوي بحرارة هادية.",
    },
    details: [
      { en: "Double-layer hood", ar: "قبعة مبطنة بطبقتين" },
      { en: "Flat drawcord with metal tips", ar: "دروستربج مبطّح بأطراف معدن" },
      { en: "2×2 ribbed cuffs and hem", ar: "ريـب ٢×٢ في الكم والوسط" },
      { en: "Embroidered TARVO logo", ar: "لوجو TARVO تطريز" },
    ],
    drop: "001",
  },
  {
    id: "hz-01",
    slug: "half-zip-sweatshirt",
    name: { en: "Half-Zip Sweatshirt", ar: "سويتشيرت نص سوستة للجنسين" },
    subtitle: { en: "300 gsm fleece", ar: "فليس قطن ٣٠٠ جرام" },
    price: 1100,
    category: "tops",
    gender: "women",
    colors: [
      { name: { en: "Cream", ar: "كريمي" }, hex: "#e8e1d3" },
      { name: { en: "Black", ar: "أسود" }, hex: "#121214" },
      { name: { en: "Grey Melange", ar: "رمادي ميلانج" }, hex: "#b7b5b0" },
    ],
    colorGalleries: [
      ["/media/colors/hz-01-2.jpg"],
      ["/media/colors/hz-01-0.jpg"],
      ["/media/colors/hz-01-1.jpg"],
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: img("p-halfzip"),
    imageAlt: {
      en: "Cream TARVO half-zip sweatshirt on a neutral studio backdrop",
      ar: "سويتشيرت TARVO نص سوستة كريمي على خلفية استوديو هادية",
    },
    badge: { en: "The layer", ar: "الطبقة العصرية" },
    story: {
      en: "A funnel neck that stands on its own and a metal half-zip you can feel. The piece you throw on over everything, in a brushed fleece that stays soft.",
      ar: "ياقة واقفة عالية بتقف لوحدها وسحّابة معدن بتحسها في إيدك. القطعة اللي تلبسها فوق أي حاجة، من فليس مدبّر بيفضل ناعم.",
    },
    fit: {
      en: "Relaxed fit, true to size. Size up for a boxier layer.",
      ar: "قصّة مريحة على المقاس. اطلب مقاس أكبر لو عايز شكل أوسع.",
    },
    modelFit: { en: "is 178 cm and wears M", ar: "طوله ١٧٨ سم ولابس M" },
    fabric: { en: "100% cotton brushed fleece · 300 gsm", ar: "فليس قطن مدبّر ١٠٠٪ · ٣٠٠ جرام" },
    care: {
      en: "Cold wash inside out. Do not tumble dry. Low iron.",
      ar: "غسيل بارد على الوش التاني. ممنوع النشّاف. كوي بحرارة هادية.",
    },
    details: [
      { en: "Metal half-zip with chin guard", ar: "سحّابة نص طول بغطاء دقن" },
      { en: "Stand collar", ar: "ياقة واقفة" },
      { en: "Ribbed cuffs", ar: "ريـب في الكم" },
      { en: "Embroidered TARVO logo", ar: "لوجو TARVO تطريز" },
    ],
    drop: "001",
  },
  {
    id: "cr-01",
    slug: "crewneck-sweatshirt",
    name: { en: "Crewneck Sweatshirt", ar: "سويتشيرت كرو نك للجنسين" },
    subtitle: { en: "300 gsm fleece", ar: "فليس قطن ٣٠٠ جرام" },
    price: 850,
    category: "tops",
    gender: "women",
    colors: [
      { name: { en: "Black", ar: "أسود" }, hex: "#121214" },
      { name: { en: "Grey Melange", ar: "رمادي ميلانج" }, hex: "#b7b5b0" },
      { name: { en: "Cream", ar: "كريمي" }, hex: "#e8e1d3" },
    ],
    colorGalleries: [
      ["/media/colors/cr-01-0.jpg"],
      ["/media/colors/cr-01-1.jpg"],
      ["/media/colors/cr-01-2.jpg"],
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: "/media/colors/cr-01-0.jpg",
    imageAlt: {
      en: "Black TARVO crewneck sweatshirt on a concrete studio backdrop",
      ar: "سويتشيرت كرو نك TARVO أسود على خلفية استوديو خرسانية",
    },
    badge: { en: "Everyday", ar: "كل يوم" },
    story: {
      en: "The quiet one. A clean crew neck with a rib collar that keeps its line, soft enough to wear all day and heavy enough to last.",
      ar: "القطعة الهادية. كرو نك نضيف بياقة مضلّعة مابتلتويش، ناعم ينفع طول اليوم وتقيل يعيش معاك.",
    },
    fit: {
      en: "Classic relaxed fit, true to size.",
      ar: "قصّة مريحة كلاسيكية على المقاس.",
    },
    modelFit: { en: "is 172 cm and wears S", ar: "طولها ١٧٢ سم ولابسة S" },
    fabric: { en: "100% cotton brushed fleece · 300 gsm", ar: "فليس قطن مدبّر ١٠٠٪ · ٣٠٠ جرام" },
    care: {
      en: "Cold wash inside out. Do not tumble dry. Low iron.",
      ar: "غسيل بارد على الوش التاني. ممنوع النشّاف. كوي بحرارة هادية.",
    },
    details: [
      { en: "2×2 rib collar", ar: "ياقة ريـب ٢×٢" },
      { en: "Ribbed cuffs and hem", ar: "ريـب في الكم والوسط" },
      { en: "Neck tape", ar: "شريط داخلي للرقبة" },
      { en: "Embroidered TARVO logo", ar: "لوجو TARVO تطريز" },
    ],
    drop: "001",
  },
  {
    id: "sw-01",
    slug: "wide-leg-sweatpants",
    name: { en: "Wide-Leg Sweatpants", ar: "بنطلون سويت واسع للجنسين" },
    subtitle: { en: "300 gsm fleece", ar: "فليس قطن ٣٠٠ جرام" },
    price: 950,
    category: "bottoms",
    gender: "men",
    colors: [
      { name: { en: "Grey Melange", ar: "رمادي ميلانج" }, hex: "#b7b5b0" },
      { name: { en: "Black", ar: "أسود" }, hex: "#121214" },
      { name: { en: "Cream", ar: "كريمي" }, hex: "#e8e1d3" },
    ],
    colorGalleries: [
      ["/media/colors/sw-01-1.jpg"],
      ["/media/colors/sw-01-0.jpg"],
      ["/media/colors/sw-01-2.jpg"],
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: img("p-sweatpants"),
    imageAlt: {
      en: "Grey wide-leg TARVO sweatpants on a hanger against a warm studio wall",
      ar: "بنطلون سويت TARVO واسع رمادي معلّق على شماعة على حيطة استوديو دافئة",
    },
    badge: { en: "New", ar: "جديد" },
    story: {
      en: "A relaxed wide leg that falls right over sneakers, an elastic waist with a flat drawcord and pockets where you need them. The everyday pant.",
      ar: "رجل واسعة مريحة بتقع مظبوط على السنيكرز، خصر مطاط بدروستربج مبطّح، وجيوب في مكانها. بنطلون كل يوم.",
    },
    fit: {
      en: "Relaxed wide leg. Elastic waist with drawcord.",
      ar: "رجل واسعة مريحة. خصر مطاط بدروستربج.",
    },
    modelFit: { en: "is 180 cm and wears M", ar: "طوله ١٨٠ سم ولابس M" },
    fabric: { en: "100% cotton brushed fleece · 300 gsm", ar: "فليس قطن مدبّر ١٠٠٪ · ٣٠٠ جرام" },
    care: {
      en: "Cold wash inside out. Do not tumble dry. Low iron.",
      ar: "غسيل بارد على الوش التاني. ممنوع النشّاف. كوي بحرارة هادية.",
    },
    details: [
      { en: "Elastic waist with flat drawcord", ar: "خصر مطاط بدروستربج مبطّح" },
      { en: "Side pockets", ar: "جيوب جانبية" },
      { en: "Wide open hem", ar: "رجل واسعة مفتوحة" },
      { en: "Embroidered TARVO logo", ar: "لوجو TARVO تطريز" },
    ],
    drop: "001",
  },
];

export const SIZES_GUIDE = {
  tops: [
    { size: "S", chest: "88–96", length: "68" },
    { size: "M", chest: "97–104", length: "70" },
    { size: "L", chest: "105–112", length: "72" },
    { size: "XL", chest: "113–120", length: "74" },
    { size: "XXL", chest: "121–128", length: "76" },
  ],
  bottoms: [
    { size: "S", waist: "72–78", inseam: "74", hip: "108–112" },
    { size: "M", waist: "79–84", inseam: "74", hip: "113–116" },
    { size: "L", waist: "85–90", inseam: "75", hip: "117–120" },
    { size: "XL", waist: "91–96", inseam: "75", hip: "121–124" },
    { size: "XXL", waist: "97–104", inseam: "76", hip: "125–128" },
  ],
};

export const LOOKBOOK = [
  {
    id: "lk-1",
    image: img("look-01"),
    kicker: { en: "Look 01", ar: "لوك ٠١" },
    title: { en: "The modern\nlayer.", ar: "الطبقة\nالعصرية." },
    copy: {
      en: "The half-zip over grey fleece, made for the in-between days.",
      ar: "النص زيب فوق الفليس الرمادي، معمول لأيام اللي بين الحر والبرد.",
    },
    href: "/product/half-zip-sweatshirt",
  },
  {
    id: "lk-2",
    image: img("look-02"),
    kicker: { en: "Look 02", ar: "لوك ٠٢" },
    title: { en: "Heavy\ncomfort.", ar: "راحة\nبوزن." },
    copy: {
      en: "The hoodie with real weight to it, from the first wear.",
      ar: "الهودي بوزن حقيقي، من أول لبسة.",
    },
    href: "/product/oversized-hoodie",
  },
  {
    id: "lk-3",
    image: img("p-crewneck"),
    kicker: { en: "Look 03", ar: "لوك ٠٣" },
    title: { en: "Soft on\nskin.", ar: "ناعم على\nالجسم." },
    copy: {
      en: "The crewneck in black, brushed inside and out.",
      ar: "الكرو نك بالأسود، مدبّر من برة وجوة.",
    },
    href: "/product/crewneck-sweatshirt",
  },
];

export const CATEGORIES: CategoryDef[] = [
  { key: "all", label: { en: "All pieces", ar: "كل القطع" } },
  { key: "tops", label: { en: "Tops", ar: "قطع علوية" } },
  { key: "bottoms", label: { en: "Bottoms", ar: "بناطيل" } },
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
  "hd-01": ["sw-01", "hz-01", "cr-01"],
  "hz-01": ["sw-01", "hd-01"],
  "cr-01": ["sw-01", "hz-01"],
  "sw-01": ["hd-01", "cr-01"],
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
