export type Bi = { en: string; ar: string };

export type ColorOption = { name: Bi; hex: string; ring?: string; stock?: Record<string, number> };

/** How many photos the dashboard allows per colour. */
export const MAX_COLOR_PHOTOS = 4;

export type Product = {
  id: string;
  slug: string;
  /** Stored base SKU (e.g. TAR-C001-HOD); variants append colour + size. */
  sku?: string;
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
  /** Public contact address shown on the policy pages and in the footer. */
  email: "tarvo.eg@gmail.com",
  instagram: "tarvo_eg",
  tiktok: "tarvo.eg",
  whatsapp: "201104436579",
  // Owner to provide the real TARVO page URL; the old numeric id opened a
  // private/personal profile, so the Facebook links hide until it's set.
  facebook: "",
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

const facebookHandle = (
  process.env.NEXT_PUBLIC_FACEBOOK || BRAND.facebook
)
  .replace(/^https?:\/\/(www\.)?facebook\.com\//, "")
  .replace(/\/$/, "");

export const FACEBOOK_URL = facebookHandle
  ? `https://www.facebook.com/${facebookHandle}`
  : "";

export const INSTAGRAM_URL = `https://www.instagram.com/${(
  process.env.NEXT_PUBLIC_INSTAGRAM || BRAND.instagram
)
  .replace(/^https?:\/\/(www\.)?instagram\.com\//, "")
  .replace(/\/$/, "")}`;

export const TIKTOK_URL = `https://www.tiktok.com/@${(
  process.env.NEXT_PUBLIC_TIKTOK || BRAND.tiktok
)
  .replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/, "")
  .replace(/^@+/, "")
  .replace(/\/$/, "")}`;

/** Dashboard-editable store settings (stored inside the catalog state). */
export type StoreSettings = {
  /** @deprecated Legacy flat fee kept only so old stored data still parses.
   *  Every customer-facing shipping price comes from `shippingZones`
   *  through lib/shipping.ts. */
  shippingFlat: number;
  /** Free standard shipping at/above this subtotal (EGP). Absent/0 disables. */
  freeShippingThreshold?: number;
  /** Per-zone delivery rates (EGP) charged to the customer by governorate. */
  shippingZones?: Partial<
    Record<"cairoGiza" | "alexandria" | "deltaCanal" | "upperEgypt" | "remote", number>
  >;
  codFee: number;
  /** Charged for a second exchange; the first one is always free. */
  exchangeFee: number;
  /** Owner "pause ordering" switch: checkout refuses new orders while on. */
  orderingPaused?: boolean;
  whatsapp?: string;
  instagram?: string;
  facebook?: string;
  tiktok?: string;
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
  // Legacy only (see StoreSettings.shippingFlat): mirrors the cheapest zone.
  shippingFlat: 76,
  freeShippingThreshold: 2500,
  shippingZones: {
    cairoGiza: 76,
    alexandria: 90,
    deltaCanal: 90,
    upperEgypt: 128,
    remote: 192,
  },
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
  const tkHandle = (
    settings?.tiktok ||
    process.env.NEXT_PUBLIC_TIKTOK ||
    BRAND.tiktok
  )
    .replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/, "")
    .replace(/^@+/, "")
    .replace(/\/$/, "");
  return {
    whatsappDigits,
    whatsappLabel: formatWhatsappDisplay(whatsappDigits),
    whatsappUrl: `https://wa.me/${whatsappDigits}`,
    instagramUrl: `https://www.instagram.com/${igHandle}`,
    instagramLabel: `@${igHandle}`,
    facebookUrl: fbId ? `https://www.facebook.com/${fbId}` : "",
    tiktokUrl: tkHandle ? `https://www.tiktok.com/@${tkHandle}` : "",
    tiktokLabel: `@${tkHandle}`,
  };
}

/** Placeholder hero photograph — replace /public/media/hero-lineup.jpg. */
export const HERO_IMAGE = "/media/hero-lineup.jpg";
export const HERO_IMAGE_ALT: Bi = {
  en: "TARVO Collection 001 lineup on models",
  ar: "تشكيلة TARVO 001 على الموديلز",
};

export const PRODUCTS: Product[] = [
  {
    id: "hd-01",
    slug: "balanced-fit-hoodie",
    sku: "TAR-C001-HOD",
    name: { en: "Essential Hoodie", ar: "هودي TARVO الأساسي" },
    subtitle: { en: "Brushed fleece", ar: "فليس مدبّر" },
    price: 1250,
    category: "tops",
    gender: "unisex",
    colors: [
      { name: { en: "Black", ar: "أسود" }, hex: "#121214" },
      { name: { en: "Grey Melange", ar: "رمادي ميلانج" }, hex: "#b7b5b0" },
      { name: { en: "Cream", ar: "كريمي" }, hex: "#e8e1d3" },
    ],
    colorGalleries: [
      ["/media/colors/hd-01-0-front.jpg", "/media/colors/hd-01-0-back.jpg", "/media/colors/hd-01-0-detail.jpg", "/media/colors/hd-01-0-model.jpg"],
      ["/media/colors/hd-01-1-front.jpg", "/media/colors/hd-01-1-back.jpg", "/media/colors/hd-01-1-detail.jpg", "/media/colors/hd-01-1-model.jpg"],
      ["/media/colors/hd-01-2-front.jpg", "/media/colors/hd-01-2-back.jpg", "/media/colors/hd-01-2-detail.jpg", "/media/colors/hd-01-2-model.jpg"],
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: "/media/colors/hd-01-0-front.jpg",
    imageAlt: {
      en: "Black TARVO hoodie on a hanger against a warm studio wall",
      ar: "هودي TARVO أسود معلّق على شماعة على حيطة استوديو دافئة",
    },
    badge: { en: "The centerpiece", ar: "قطعة التشكيلة" },
    story: {
      en: "The piece the collection is built around. Soft brushed fleece, an easy balanced shape, and a hood you can pull up when the breeze picks up — made to be worn on repeat.",
      ar: "القطعة اللي الكولكشن كله اتبنى حواليها. فليس مدبّر ناعم، وقصّة متوازنة مريحة، وقبعة تطلعها لو الجو برد — معمولة تتلبس غسلة ورا غسلة.",
    },
    fit: {
      en: "Balanced unisex fit — neither tight nor oversized. Take your usual size; between sizes, size up.",
      ar: "قصّة متوازنة يونيسكس — لا ضيقة ولا واسعة زيادة. خد مقاسك المعتاد، ولو بين مقاسين خد الأكبر.",
    },
    fabric: { en: "Cotton-rich brushed fleece", ar: "فليس مدبّر غني بالقطن" },
    care: {
      en: "Cold wash inside out. Do not tumble dry. Low iron.",
      ar: "غسيل بارد على الوش التاني. ممنوع النشّاف. كوي بحرارة هادية.",
    },
    details: [
      { en: "Hood with adjustable drawcord", ar: "قبعة بدروستربج يتظبط" },
      { en: "Ribbed cuffs and hem", ar: "ريـب في الكم والوسط" },
      { en: "Balanced relaxed fit", ar: "قصّة متوازنة مريحة" },
      { en: "TARVO logo detail", ar: "تفصيلة لوجو TARVO" },
    ],
    drop: "001",
  },
  {
    id: "hz-01",
    slug: "half-zip-sweatshirt",
    sku: "TAR-C001-HZS",
    name: { en: "Half-Zip Sweatshirt", ar: "سويتشيرت TARVO نص سوستة" },
    subtitle: { en: "Brushed fleece", ar: "فليس مدبّر" },
    price: 1100,
    category: "tops",
    gender: "unisex",
    colors: [
      { name: { en: "Cream", ar: "كريمي" }, hex: "#e8e1d3" },
      { name: { en: "Black", ar: "أسود" }, hex: "#121214" },
      { name: { en: "Grey Melange", ar: "رمادي ميلانج" }, hex: "#b7b5b0" },
    ],
    colorGalleries: [
      ["/media/colors/hz-01-2-front.jpg", "/media/colors/hz-01-2-back.jpg", "/media/colors/hz-01-2-detail.jpg", "/media/colors/hz-01-2-model.jpg"],
      ["/media/colors/hz-01-0-front.jpg", "/media/colors/hz-01-0-back.jpg", "/media/colors/hz-01-0-detail.jpg", "/media/colors/hz-01-0-model.jpg"],
      ["/media/colors/hz-01-1-front.jpg", "/media/colors/hz-01-1-back.jpg", "/media/colors/hz-01-1-detail.jpg", "/media/colors/hz-01-1-model.jpg"],
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: "/media/colors/hz-01-2-front.jpg",
    imageAlt: {
      en: "Cream TARVO half-zip sweatshirt on a neutral studio backdrop",
      ar: "سويتشيرت TARVO نص سوستة كريمي على خلفية استوديو هادية",
    },
    badge: { en: "The layer", ar: "الطبقة اللي فوق" },
    story: {
      en: "A stand-up funnel neck and a half-zip front. The layer you throw on over everything, cut in soft brushed fleece.",
      ar: "ياقة واقفة عالية وسحّابة نص طول. الطبقة اللي تلبسها فوق أي حاجة، من فليس مدبّر ناعم.",
    },
    fit: {
      en: "Relaxed fit, true to size. Size up for a boxier layer.",
      ar: "قصّة مريحة على المقاس. اطلب مقاس أكبر لو عايز شكل أوسع.",
    },
    fabric: { en: "Cotton-rich brushed fleece", ar: "فليس مدبّر غني بالقطن" },
    care: {
      en: "Cold wash inside out. Do not tumble dry. Low iron.",
      ar: "غسيل بارد على الوش التاني. ممنوع النشّاف. كوي بحرارة هادية.",
    },
    details: [
      { en: "Stand-up funnel collar", ar: "ياقة واقفة" },
      { en: "Half-zip front", ar: "سحّابة نص طول" },
      { en: "Ribbed cuffs", ar: "ريـب في الكم" },
      { en: "TARVO logo detail", ar: "تفصيلة لوجو TARVO" },
    ],
    drop: "001",
  },
  {
    id: "cr-01",
    slug: "crewneck-sweatshirt",
    sku: "TAR-C001-CRN",
    name: { en: "Crewneck Sweatshirt", ar: "سويتشيرت TARVO كرو نك" },
    subtitle: { en: "Brushed fleece", ar: "فليس مدبّر" },
    price: 850,
    category: "tops",
    gender: "unisex",
    colors: [
      { name: { en: "Black", ar: "أسود" }, hex: "#121214" },
      { name: { en: "Grey Melange", ar: "رمادي ميلانج" }, hex: "#b7b5b0" },
      { name: { en: "Cream", ar: "كريمي" }, hex: "#e8e1d3" },
    ],
    colorGalleries: [
      ["/media/colors/cr-01-0-front.jpg", "/media/colors/cr-01-0-back.jpg", "/media/colors/cr-01-0-detail.jpg", "/media/colors/cr-01-0-model.jpg"],
      ["/media/colors/cr-01-1-front.jpg", "/media/colors/cr-01-1-back.jpg", "/media/colors/cr-01-1-detail.jpg", "/media/colors/cr-01-1-model.jpg"],
      ["/media/colors/cr-01-2-front.jpg", "/media/colors/cr-01-2-back.jpg", "/media/colors/cr-01-2-detail.jpg", "/media/colors/cr-01-2-model.jpg"],
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: "/media/colors/cr-01-0-front.jpg",
    imageAlt: {
      en: "Black TARVO crewneck sweatshirt on a concrete studio backdrop",
      ar: "سويتشيرت كرو نك TARVO أسود على خلفية استوديو خرسانية",
    },
    badge: { en: "Everyday", ar: "كل يوم" },
    story: {
      en: "The quiet one. A clean crew neck, a ribbed collar and cuffs, soft enough to wear all day and easy to style with everything you already own.",
      ar: "القطعة الهادية. كرو نك نضيف بياقة وكم ريـب، ناعم ينفع طول اليوم وسهل يتنسّق مع أي حاجة عندك.",
    },
    fit: {
      en: "Classic relaxed fit, true to size.",
      ar: "قصّة مريحة كلاسيكية على المقاس.",
    },
    fabric: { en: "Cotton-rich brushed fleece", ar: "فليس مدبّر غني بالقطن" },
    care: {
      en: "Cold wash inside out. Do not tumble dry. Low iron.",
      ar: "غسيل بارد على الوش التاني. ممنوع النشّاف. كوي بحرارة هادية.",
    },
    details: [
      { en: "Ribbed collar, cuffs and hem", ar: "ريـب في الياقة والكم والوسط" },
      { en: "Classic relaxed fit", ar: "قصّة كلاسيكية مريحة" },
      { en: "Soft brushed fleece", ar: "فليس مدبّر ناعم" },
      { en: "TARVO logo detail", ar: "تفصيلة لوجو TARVO" },
    ],
    drop: "001",
  },
  {
    id: "sw-01",
    slug: "wide-leg-sweatpants",
    sku: "TAR-C001-WSP",
    name: { en: "Wide-Leg Sweatpants", ar: "سويت بانت TARVO واسع" },
    subtitle: { en: "Brushed fleece", ar: "فليس مدبّر" },
    price: 950,
    category: "bottoms",
    gender: "unisex",
    colors: [
      { name: { en: "Grey Melange", ar: "رمادي ميلانج" }, hex: "#b7b5b0" },
      { name: { en: "Black", ar: "أسود" }, hex: "#121214" },
      { name: { en: "Cream", ar: "كريمي" }, hex: "#e8e1d3" },
    ],
    colorGalleries: [
      ["/media/colors/sw-01-1-front.jpg", "/media/colors/sw-01-1-side.jpg", "/media/colors/sw-01-1-detail.jpg", "/media/colors/sw-01-1-model.jpg"],
      ["/media/colors/sw-01-0-front.jpg", "/media/colors/sw-01-0-side.jpg", "/media/colors/sw-01-0-detail.jpg", "/media/colors/sw-01-0-model.jpg"],
      ["/media/colors/sw-01-2-front.jpg", "/media/colors/sw-01-2-side.jpg", "/media/colors/sw-01-2-detail.jpg", "/media/colors/sw-01-2-model.jpg"],
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: "/media/colors/sw-01-1-front.jpg",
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
    fabric: { en: "Cotton-rich brushed fleece", ar: "فليس مدبّر غني بالقطن" },
    care: {
      en: "Cold wash inside out. Do not tumble dry. Low iron.",
      ar: "غسيل بارد على الوش التاني. ممنوع النشّاف. كوي بحرارة هادية.",
    },
    details: [
      { en: "Elastic waist with drawcord", ar: "خصر مطاط بدروستربج" },
      { en: "Side pockets", ar: "جيوب جانبية" },
      { en: "Wide open hem", ar: "رجل واسعة مفتوحة" },
      { en: "TARVO logo detail", ar: "تفصيلة لوجو TARVO" },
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
    kicker: { en: "Look 01", ar: "لوك 01" },
    title: { en: "The modern\nlayer.", ar: "الطبقة\nالعصرية." },
    copy: {
      en: "The cream half-zip, made for the in-between days.",
      ar: "النص زيب الكريمي، معمول لأيام اللي بين الحر والبرد.",
    },
    href: "/product/half-zip-sweatshirt",
  },
  {
    id: "lk-2",
    image: img("look-02"),
    kicker: { en: "Look 02", ar: "لوك 02" },
    title: { en: "Easy\ncomfort.", ar: "راحة\nسهلة." },
    copy: {
      en: "The hoodie in soft brushed fleece, made for everyday wear.",
      ar: "الهودي من فليس مدبّر ناعم، معمول للبس كل يوم.",
    },
    href: "/product/balanced-fit-hoodie",
  },
  {
    id: "lk-3",
    image: img("p-crewneck"),
    kicker: { en: "Look 03", ar: "لوك 03" },
    title: { en: "Soft on\nskin.", ar: "ناعم على\nالجسم." },
    copy: {
      en: "The crewneck in black, soft and easy to layer.",
      ar: "الكرو نك بالأسود، ناعم وسهل يتنسّق.",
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
  // Paused by owner decision (Dec 2026) — all three live codes were 10% with
  // no expiry/usage cap (and SET15's name mismatched its 10% value). Kept in
  // the seed but inactive so a reset never re-enables them unintentionally.
  { code: "FIRSTTIME", percent: 15, active: false },
  { code: "TARVO10", percent: 10, active: false },
  { code: "SET15", percent: 15, minItems: 3, active: false },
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
