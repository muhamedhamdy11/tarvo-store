"use client";

import { useState } from "react";
import { EDITABLE_TEXT_KEYS, SIZES_GUIDE, type StoreSettings } from "@/lib/data";
import { applyPolicyOverrides, buildPolicies } from "@/lib/policies";
import { buildFaq } from "@/lib/faq";
import { STORE_DICTS } from "@/lib/i18n";
import { manualWallet, normalizeWalletNumber } from "@/lib/manual-wallet";
import { cx } from "@/lib/format";
import { SHIPPING_ZONE_LABELS, SHIPPING_ZONE_ORDER } from "@/lib/shipping";

const C = {
  ar: {
    feesTitle: "الشحن والرسوم",
    feesHint: "الأرقام دي هي اللي العميل بيدفعها فعليًا — الشحن، ورسوم الدفع عند الاستلام، وتكلفة أي استبدال بعد الأول (أول استبدال مجاني دايمًا). بتشتغل فورًا في السلة والدفع وTAVI والسياسات والأسئلة الشائعة.",
    shippingFlat: "الشحن العادي (ج.م)",
    freeShippingThreshold: "شحن مجاني فوق (ج.م) — صفر للإلغاء",
    codFee: "رسوم الكاش عند الاستلام (ج.م)",
    exchangeFee: "تكلفة الاستبدال بعد الأول (ج.م)",
    feesInvalid: "اكتب أرقام صحيحة (٠ أو أكتر).",
    pauseLabel: "إيقاف استقبال الأوردرات مؤقتًا",
    pauseHint: "لو مفعّل، زر الشراء وصفحة الدفع هيقفلوا برسالة واضحة للعميل إن الأوردرات متوقفة مؤقتًا — والمنتجات تفضل ظاهرة في المتجر. شيل العلامة أول ما ترجع تستقبل أوردرات.",
    walletTitle: "محفظة اتصالات كاش (دفع احتياطي)",
    walletHint:
      "اختياري. لو مفعّل، صفحة الدفع هتعرض تحويل يدوي على محفظة اتصالات كاش جانب الدفع عند الاستلام: العميل يحوّل الإجمالي على رقم المحفظة ده، والطلب يفضل «في الانتظار» لحد ما تأكد التحويل من صفحة الطلب. سيب الرقم فاضي عشان الخيار يختفي.",
    walletEnabledLabel: "تفعيل الدفع اليدوي على المحفظة",
    walletNumber: "رقم محفظة النشاط",
    walletNumberHint: "رقم موبايل مصري ١١ رقم — مثال: 01112345678",
    walletName: "اسم المحفظة (اختياري)",
    walletNameHint: "الاسم اللي بيظهر للعميل في تطبيق المحفظة وقت التحويل — مثال: TARVO.",
    walletInvalid:
      "اكتب رقم موبايل مصري صحيح (١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015) — أو سيبه فاضي.",
    socialsTitle: "روابط التواصل",
    socialsHint: "الروابط دي بتظهر في الموقع كله: الهيدر والفوتر والأزرار العائمة وTAVI. سيب الخانة فاضية عشان ترجع للافتراضي.",
    whatsapp: "رقم الواتساب (بصيغة دولية)",
    whatsappHint: "أرقام بس من غير + أو مسافات — مثال: 201104436579",
    instagram: "حساب إنستجرام",
    instagramHint: "اسم المستخدم بس — مثال: tarvo_eg",
    facebook: "صفحة فيسبوك",
    facebookHint: "رقم الصفحة أو اسمها — مثال: 61597059798",
    socialsInvalid: "راجع صيغة الروابط: الواتساب أرقام بس (٨–١٥ رقم)، والإنستجرام اسم مستخدم صح.",
    barTitle: "شريط الإعلان العلوي",
    barHint: "النصوص اللي شريطها أسود فوق الموقع في كل صفحة.",
    textsTitle: "نصوص الواجهة الرئيسية",
    textsHint: "عناوين وأوصاف الصفحة الرئيسية. امسح أي نص عشان يرجع للأصلي. التغيير بيظهر بعد تحديث الصفحة.",
    langAr: "بالعربي",
    langEn: "بالإنجليزي",
    save: "حفظ القسم",
    saved: "اتحفظ ✓",
    saveError: "مقدرناش نحفظ — جرّب تاني.",
    sizesTitle: "دليل المقاسات",
    sizesHint: "جداول السنتيمتر اللي العميل بيشوفها في صفحة المنتج وصفحة المقاسات، وأداة «اعرف مقاسك» بتحسب منها. اكتب مقاسات العينة الحقيقية (القطعة متفرشة). ضيف أو احذف صفوف، وأي صف من غير مقاس بيتحذف عند الحفظ.",
    topsLabel: "القطع العلوية",
    bottomsLabel: "البناطيل",
    colSize: "المقاس",
    colChest: "الصدر (سم)",
    colLength: "الطول (سم)",
    colWaist: "الوسط (سم)",
    colInseam: "طول الساق (سم)",
    colHip: "الورك (سم، اختياري)",
    addRow: "إضافة صف",
    removeRow: "حذف الصف",
    imagesTitle: "صور الواجهة الرئيسية",
    imagesHint: "روابط صور الأقسام الرئيسية. سيب الخانة فاضية عشان تفضل الصورة الافتراضية. الصق رابط صورة مرفوعة من الداشبورد (من صفحة المنتجات) أو مسارًا يبدأ بـ /media/.",
    heroImg: "صورة الواجهة الكبيرة",
    collImg: "صورة المجموعات",
    lookImg: "صورة الإطلالات",
    imagesInvalid: "كل رابط صورة لازم يبدأ بـ / أو http، أو سيبه فاضي.",
    materialsTitle: "خامات المنتجات (فهرس الخامات)",
    materialsHint: "القايمة اللي بتظهر تحت قسم «معاييرنا» في الصفحة الرئيسية. سيبها فاضية عشان الفهرس يختفي — لما تبدأ بمنتجات حقيقية ضيف خاماتها هنا وهتظهر فورًا.",
    matSpec: "المواصفة",
    matColor: "اللون",
    policiesTitle: "نصوص السياسات",
    policiesHint: "المقدمة وأقسام كل سياسة من الأربعة. اكتب كل فقرة لوحدها وافصل بين الفقرات بسطر فاضي، وكل نقطة في سطر لوحدها. امسح عنوان القسم ونصه عشان يرجع للأصلي.",
    faqTitle: "الأسئلة الشائعة",
    faqHint: "أسئلة وأجوبة الصفحة الرئيسية. ضيف أو احذف أو عدّل — بتظهر فورًا بعد الحفظ.",
    introLabel: "المقدمة",
    sectionTitleLabel: "عنوان القسم",
    bodyLabel: "النص (افصل الفقرات بسطر فاضي)",
    pointsLabel: "نقاط (كل نقطة في سطر لوحدها)",
    addSection: "إضافة قسم",
    removeSection: "حذف القسم",
    addFaq: "إضافة سؤال",
    removeFaq: "حذف السؤال",
    questionLabel: "السؤال",
    answerLabel: "الإجابة",
    automationTitle: "ربط خارجي (الأتمتة)",
    automationHint: "لما يحصل حدث في المتجر (طلب جديد، تغيير حالة طلب، اشتراك في النشرة، تقييم جديد) بنبعت نسخة منه لرابط الربط اللي تحت — مثلًا رابط سيناريو في Make أو n8n عشان يكمل الخطوة اللي بعدها (رسالة واتساب، إضافة لجدول…). سيب الرابط فاضي لو مش محتاج ربط دلوقتي.",
    automationUrl: "رابط الربط (Webhook URL)",
    automationUrlHint: "رابط يبدأ بـ https — من أداة الربط بتاعتك. مثال: رابط Webhook في Make أو n8n.",
    automationSecret: "كلمة السر الاختيارية",
    automationSecretHint: "لو حطيت كلمة سر هنا، كل رسالة هتروح ومعاها هيدر x-tarvo-secret عشان الأداة تتأكد إنها من TARVO.",
    automationInvalid: "رابط الربط مش مظبوط — لازم يبدأ بـ https (أو http على جهازك المحلي بس للتجربة).",
    automationEvents: "الأحداث اللي بتتبعت: order.created (طلب جديد) · order.status_changed (حالة الطلب اتغيرت) · newsletter.subscribed (اشتراك جديد) · review.created (تقييم جديد).",
    automationTest: "إرسال حدث اختبار",
    automationTestOk: "وصل ✓ — الرابط بيرد صح.",
    automationTestFail: "الاختبار ما وصلش — اتأكد إن الرابط محفوظ وبيقبل POST.",
  },
  en: {
    title: "Store settings",
    feesTitle: "Shipping & fees",
    feesHint: "These are the exact amounts customers pay — shipping, the cash-on-delivery fee, and the fee for any exchange after the first (the first exchange is always free). They apply instantly in the bag, checkout, TAVI, policies and FAQ.",
    shippingFlat: "Standard shipping (EGP)",
    freeShippingThreshold: "Free shipping over (EGP) — 0 to disable",
    codFee: "Cash-on-delivery fee (EGP)",
    exchangeFee: "Later exchange fee (EGP)",
    feesInvalid: "Enter valid numbers (0 or more).",
    pauseLabel: "Pause new orders temporarily",
    pauseHint: "When on, buying buttons and checkout close with a clear customer message that orders are paused for now — products stay visible in the shop. Untick as soon as you're ready to take orders again.",
    walletTitle: "Etisalat Cash wallet (backup payment)",
    walletHint:
      'Optional. When enabled, checkout offers a manual Etisalat Cash transfer next to cash on delivery: the customer sends the total to this wallet number and the order stays "pending" until you confirm the transfer from the order page. Leave the number empty to hide the option.',
    walletEnabledLabel: "Enable manual wallet payments",
    walletNumber: "Business wallet number",
    walletNumberHint: "Egyptian mobile number, 11 digits — e.g. 01112345678",
    walletName: "Wallet name (optional)",
    walletNameHint: "The name customers see on the wallet app for verification — e.g. TARVO.",
    walletInvalid:
      "Enter a valid Egyptian mobile number (11 digits, starts with 010, 011, 012 or 015) — or leave it empty.",
    socialsTitle: "Social links",
    socialsHint: "Used across the whole site: header, footer, floating buttons and TAVI. Leave a field empty to fall back to the default.",
    whatsapp: "WhatsApp number (international)",
    whatsappHint: "Digits only, no + or spaces — e.g. 201104436579",
    instagram: "Instagram handle",
    instagramHint: "Username only — e.g. tarvo_eg",
    facebook: "Facebook page",
    facebookHint: "Page ID or username — e.g. 61597059798",
    socialsInvalid: "Check the formats: WhatsApp digits only (8–15), Instagram a valid username.",
    barTitle: "Announcement bar",
    barHint: "The texts in the dark bar on top of every page.",
    textsTitle: "Homepage texts",
    textsHint: "Homepage titles and copy. Clear a field to restore the original. Changes show after a page refresh.",
    langAr: "Arabic",
    langEn: "English",
    save: "Save section",
    saved: "Saved ✓",
    saveError: "Couldn't save — try again.",
    sizesTitle: "Size guide",
    sizesHint: "The centimetre charts customers see on product pages and the size-guide page; the fit finder calculates from them. Enter the real sample measurements (garment laid flat). Add or remove rows; rows without a size are dropped on save.",
    topsLabel: "Tops",
    bottomsLabel: "Bottoms",
    colSize: "Size",
    colChest: "Chest (cm)",
    colLength: "Length (cm)",
    colWaist: "Waist (cm)",
    colInseam: "Inseam (cm)",
    colHip: "Hip (cm, optional)",
    addRow: "Add row",
    removeRow: "Remove row",
    imagesTitle: "Homepage images",
    imagesHint: "Main-section image links. Leave a field empty to keep the default. Paste an uploaded image URL from the dashboard or a /media/... path.",
    heroImg: "Hero image",
    collImg: "Collection card",
    lookImg: "Lookbook image",
    imagesInvalid: "Every image link must start with / or http, or be left empty.",
    materialsTitle: "Product materials (materials index)",
    materialsHint: "The list shown under the Standards section on the homepage. Leave it empty to hide the index — add your real materials here when products launch and they appear instantly.",
    matSpec: "Spec",
    matColor: "Colour",
    policiesTitle: "Policy texts",
    policiesHint: "Intro and sections of all four policies. One paragraph per block (blank line between paragraphs), one bullet per line. Clear a section to restore the original.",
    faqTitle: "FAQ",
    faqHint: "Homepage questions and answers. Add, remove or edit — applied immediately on save.",
    introLabel: "Intro",
    sectionTitleLabel: "Section title",
    bodyLabel: "Body (blank line between paragraphs)",
    pointsLabel: "Bullets (one per line)",
    addSection: "Add section",
    removeSection: "Remove section",
    addFaq: "Add question",
    removeFaq: "Remove question",
    questionLabel: "Question",
    answerLabel: "Answer",
    automationTitle: "External connection (automation)",
    automationHint: "When something happens in the store (new order, order status change, newsletter signup, new review) we send a copy to the connection link below — e.g. a Make or n8n webhook scenario that takes the next step (WhatsApp message, spreadsheet row…). Leave the link empty if you don't need it yet.",
    automationUrl: "Webhook URL",
    automationUrlHint: "A link starting with https — from your automation tool, e.g. a Make or n8n webhook URL.",
    automationSecret: "Optional secret",
    automationSecretHint: "If set, every delivery carries an x-tarvo-secret header so your tool can verify it came from TARVO.",
    automationInvalid: "The link looks wrong — it must start with https (http only for localhost testing).",
    automationEvents: "Events sent: order.created · order.status_changed · newsletter.subscribed · review.created.",
    automationTest: "Send test event",
    automationTestOk: "Delivered ✓ — the endpoint responded fine.",
    automationTestFail: "Test didn't arrive — check the saved link accepts POST.",
  },
} as const;

type Lang = keyof typeof C;
type Copy = { readonly [K in keyof (typeof C)["ar"]]: string };

const BAR_KEYS = ["home.barShip", "home.returns14", "home.trusted"] as const;
const LONG_KEYS = new Set([
  "home.lead",
  "home.editCopy",
  "home.standardCopy",
  "home.setCopy",
  "home.newsCopy",
  "collections.copy",
  "shop.copy",
  "footer.note",
]);

const DEFAULT_HERO_IMGS = ["/media/hero-lineup.jpg", "/media/look-hoodie.jpg", "/media/look-sweatpants.jpg"];
const DEFAULT_COLL_IMGS = ["/media/p-hoodie.jpg", "/media/p-halfzip.jpg", "/media/p-crewneck.jpg", "/media/p-sweatpants.jpg"];
const DEFAULT_LOOK_IMGS = ["/media/look-01.jpg", "/media/look-02.jpg", "/media/p-crewneck.jpg"];

const smallBtn =
  "rounded-full border border-bone/20 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/75 uppercase transition hover:border-bone hover:text-bone disabled:opacity-30";

function effectiveText(settings: StoreSettings, lang: "ar" | "en", key: string): string {
  return settings.texts?.[lang]?.[key] ?? STORE_DICTS[lang][key as keyof (typeof STORE_DICTS)["ar"]] ?? "";
}

export function SettingsManager({
  lang,
  initial,
  onlineWallet,
}: {
  lang: Lang;
  initial: StoreSettings;
  onlineWallet?: boolean;
}) {
  const c: Copy = C[lang];
  const [current, setCurrent] = useState<StoreSettings>(initial);
  const [fees, setFees] = useState({
    shippingFlat: String(initial.shippingFlat),
    freeShippingThreshold: String(initial.freeShippingThreshold ?? 2500),
    codFee: String(initial.codFee),
    exchangeFee: String(initial.exchangeFee),
  });
  const [zones, setZones] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      SHIPPING_ZONE_ORDER.map((z) => [z, String(initial.shippingZones?.[z] ?? "")])
    )
  );
  const [socials, setSocials] = useState({
    whatsapp: initial.whatsapp ?? "",
    instagram: initial.instagram ?? "",
    facebook: initial.facebook ?? "",
  });
  const [paused, setPaused] = useState(initial.orderingPaused === true);
  const [wallet, setWallet] = useState({
    enabled: initial.walletEnabled !== false,
    number: initial.walletNumber ?? "",
    name: initial.walletName ?? "",
  });
  const [texts, setTexts] = useState<{ ar: Record<string, string>; en: Record<string, string> }>(() => {
    const init = (l: "ar" | "en") =>
      Object.fromEntries(EDITABLE_TEXT_KEYS.map((k) => [k, effectiveText(initial, l, k)]));
    return { ar: init("ar"), en: init("en") };
  });
  const [sgTops, setSgTops] = useState<Array<Record<string, string>>>(() =>
    (initial.sizeGuide?.tops ?? SIZES_GUIDE.tops).map((r) => ({ ...r }))
  );
  const [sgBottoms, setSgBottoms] = useState<Array<Record<string, string>>>(() =>
    (initial.sizeGuide?.bottoms ?? SIZES_GUIDE.bottoms).map((r) => ({ ...r }))
  );
  const [homeImgs, setHomeImgs] = useState({
    heroSlides: [0, 1, 2].map((i) => initial.homeImages?.heroSlides?.[i] ?? ""),
    collections: [0, 1, 2, 3].map((i) => initial.homeImages?.collections?.[i] ?? ""),
    lookbook: [0, 1, 2].map((i) => initial.homeImages?.lookbook?.[i] ?? ""),
  });
  const basePolicies = applyPolicyOverrides(
    buildPolicies({
      shippingFlat: initial.shippingFlat,
      codFee: initial.codFee,
      exchangeFee: initial.exchangeFee,
    }),
    initial.policies
  );
  const [polDraft, setPolDraft] = useState<Record<string, {
    introAr: string;
    introEn: string;
    sections: Array<{
      titleAr: string;
      titleEn: string;
      bodyAr: string;
      bodyEn: string;
      pointsAr: string;
      pointsEn: string;
    }>;
  }>>(() =>
    Object.fromEntries(
      basePolicies.map((p) => [
        p.slug,
        {
          introAr: p.intro.ar,
          introEn: p.intro.en,
          sections: p.sections.map((s) => ({
            titleAr: s.title.ar,
            titleEn: s.title.en,
            bodyAr: s.body.map((b) => b.ar).join("\n\n"),
            bodyEn: s.body.map((b) => b.en).join("\n\n"),
            pointsAr: (s.points ?? []).map((pt) => pt.ar).join("\n"),
            pointsEn: (s.points ?? []).map((pt) => pt.en).join("\n"),
          })),
        },
      ])
    )
  );
  const [faqDraft, setFaqDraft] = useState(() =>
    (
      initial.faq?.length
        ? initial.faq
        : buildFaq(
            {
              shippingFlat: initial.shippingFlat,
              codFee: initial.codFee,
              exchangeFee: initial.exchangeFee,
            },
            onlineWallet ??
              (process.env.NEXT_PUBLIC_PAYMENT_MODE || "demo").toLowerCase() !== "demo",
            manualWallet(initial).active
          )
    ).map((f) => ({ qAr: f.q.ar, qEn: f.q.en, aAr: f.a.ar, aEn: f.a.en }))
  );
  const [matDraft, setMatDraft] = useState(() =>
    (initial.materials ?? []).map((m) => ({
      nameAr: m.name.ar,
      nameEn: m.name.en,
      spec: m.spec,
      hex: m.hex,
    }))
  );
  const [automation, setAutomation] = useState({
    url: initial.automationWebhookUrl ?? "",
    secret: initial.automationWebhookSecret ?? "",
  });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"ok" | "fail" | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [savedFlash, setSavedFlash] = useState<string | null>(null);
  const [error, setError] = useState("");

  const save = async (section: string, next: StoreSettings) => {
    setSaving(section);
    setError("");
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: next }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; settings?: StoreSettings } | null;
      if (!res.ok || !data?.ok) throw new Error("save failed");
      setCurrent(data.settings ?? next);
      setSavedFlash(section);
      window.setTimeout(() => setSavedFlash((s) => (s === section ? null : s)), 2000);
    } catch {
      setError(c.saveError);
    } finally {
      setSaving(null);
    }
  };

  const saveFees = () => {
    const parse = (v: string) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n) : null;
    };
    const shippingFlat = parse(fees.shippingFlat);
    const freeShippingThreshold = parse(fees.freeShippingThreshold);
    const codFee = parse(fees.codFee);
    const exchangeFee = parse(fees.exchangeFee);
    const shippingZones: Record<string, number> = {};
    for (const z of SHIPPING_ZONE_ORDER) {
      const raw = zones[z]?.trim();
      if (!raw) continue;
      const n = parse(raw);
      if (n === null) {
        setError(c.feesInvalid);
        return;
      }
      shippingZones[z] = n;
    }
    if (shippingFlat === null || freeShippingThreshold === null || codFee === null || exchangeFee === null) {
      setError(c.feesInvalid);
      return;
    }
    void save("fees", {
      ...current,
      shippingFlat,
      ...(freeShippingThreshold > 0 ? { freeShippingThreshold } : { freeShippingThreshold: undefined }),
      ...(Object.keys(shippingZones).length ? { shippingZones } : { shippingZones: undefined }),
      codFee,
      exchangeFee,
      ...(paused ? { orderingPaused: true } : { orderingPaused: undefined }),
    });
  };

  const saveWallet = () => {
    const rawNumber = wallet.number.trim();
    const number = normalizeWalletNumber(rawNumber);
    if (rawNumber && !number) {
      setError(c.walletInvalid);
      return;
    }
    const name = wallet.name.trim().slice(0, 80);
    void save("wallet", {
      ...current,
      ...(number
        ? {
            walletNumber: number,
            walletEnabled: wallet.enabled,
            ...(name ? { walletName: name } : {}),
          }
        : { walletNumber: undefined, walletEnabled: undefined, walletName: undefined }),
    });
  };

  const saveSocials = () => {
    const whatsapp = socials.whatsapp.replace(/\D/g, "");
    const instagram = socials.instagram.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@+/, "").replace(/\/$/, "");
    const facebook = socials.facebook.trim().replace(/^https?:\/\/(www\.)?facebook\.com\//, "").replace(/\/$/, "");
    const badWa = whatsapp.length > 0 && (whatsapp.length < 8 || whatsapp.length > 15);
    const badIg = instagram.length > 0 && !/^[A-Za-z0-9_.]{1,30}$/.test(instagram);
    const badFb = facebook.length > 0 && !/^[A-Za-z0-9_.-]{1,100}$/.test(facebook);
    if (badWa || badIg || badFb) {
      setError(c.socialsInvalid);
      return;
    }
    void save("socials", {
      ...current,
      ...(whatsapp ? { whatsapp } : { whatsapp: undefined }),
      ...(instagram ? { instagram } : { instagram: undefined }),
      ...(facebook ? { facebook } : { facebook: undefined }),
    });
  };

  const saveTexts = (keys: readonly string[]) => {
    const clean = (src: Record<string, string>) => {
      const out: Record<string, string> = {};
      for (const k of keys) {
        const v = (src[k] ?? "").trim();
        const def = STORE_DICTS.ar[k as keyof (typeof STORE_DICTS)["ar"]] ?? "";
        void def;
        if (v) out[k] = v.slice(0, 300);
      }
      return out;
    };
    const mergedAr = { ...(current.texts?.ar ?? {}), ...clean(texts.ar) };
    const mergedEn = { ...(current.texts?.en ?? {}), ...clean(texts.en) };
    // Values equal to the built-in dict are stored too — harmless, and
    // clearing a field removes the override (falls back to the dict).
    for (const k of keys) {
      if (!texts.ar[k]?.trim()) delete mergedAr[k];
      if (!texts.en[k]?.trim()) delete mergedEn[k];
    }
    void save("texts", { ...current, texts: { ar: mergedAr, en: mergedEn } });
  };

  const savePolicies = () => {
    const splitParas = (t: string) =>
      t.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).slice(0, 8);
    const splitLines = (t: string) =>
      t.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 8);
    const policies: NonNullable<StoreSettings["policies"]> = {};
    for (const [slug, d] of Object.entries(polDraft)) {
      const zip = (ar: string[], en: string[]) =>
      Array.from({ length: Math.max(ar.length, en.length) }, (_, i) => ({
        ar: ar[i] ?? "",
        en: en[i] ?? "",
      }));
    const sections = d.sections
        .map((s) => ({
          title: { ar: s.titleAr.trim().slice(0, 120), en: s.titleEn.trim().slice(0, 120) },
          body: zip(splitParas(s.bodyAr), splitParas(s.bodyEn)),
          points: zip(splitLines(s.pointsAr), splitLines(s.pointsEn)),
        }))
        .filter(
          (s) =>
            s.title.ar || s.title.en || s.body.length
        )
        .map((s) => ({
          title: s.title,
          body: s.body,
          ...(s.points.some((p) => p.ar || p.en) ? { points: s.points } : {}),
        }));
      const introAr = d.introAr.trim();
      const introEn = d.introEn.trim();
      const entry: {
        intro?: { ar: string; en: string };
        sections?: typeof sections;
      } = {};
      if (introAr || introEn) entry.intro = { ar: introAr.slice(0, 2000), en: introEn.slice(0, 2000) };
      if (sections.length) entry.sections = sections;
      if (Object.keys(entry).length) policies[slug] = entry;
    }
    void save("policies", {
      ...current,
      ...(Object.keys(policies).length ? { policies } : { policies: undefined }),
    });
  };

  const saveFaq = () => {
    const faq = faqDraft
      .map((r) => ({
        q: { ar: r.qAr.trim().slice(0, 300), en: r.qEn.trim().slice(0, 300) },
        a: { ar: r.aAr.trim().slice(0, 1500), en: r.aEn.trim().slice(0, 1500) },
      }))
      .filter((f) => (f.q.ar || f.q.en) && (f.a.ar || f.a.en))
      .slice(0, 12);
    void save("faq", { ...current, ...(faq.length ? { faq } : { faq: undefined }) });
  };

  const saveMaterials = () => {
    const materials = matDraft
      .map((r) => ({
        name: { ar: r.nameAr.trim().slice(0, 60), en: r.nameEn.trim().slice(0, 60) },
        spec: r.spec.trim().slice(0, 20),
        hex: /^#[0-9a-fA-F]{6}$/.test(r.hex) ? r.hex : "#c9ad8b",
      }))
      .filter((m) => m.name.ar || m.name.en)
      .slice(0, 12);
    void save("materials", {
      ...current,
      ...(materials.length ? { materials } : { materials: undefined }),
    });
  };

  const saveAutomation = () => {
    const url = automation.url.trim().slice(0, 500);
    const secret = automation.secret.replace(/\s+/g, "").slice(0, 120);
    if (url) {
      let valid = false;
      try {
        const u = new URL(url);
        const local = ["localhost", "127.0.0.1", "::1"].includes(u.hostname.toLowerCase());
        valid = !u.username && !u.password && (u.protocol === "https:" || (u.protocol === "http:" && local));
      } catch {
        valid = false;
      }
      if (!valid) {
        setError(c.automationInvalid);
        return;
      }
    }
    void save("automation", {
      ...current,
      ...(url ? { automationWebhookUrl: url } : { automationWebhookUrl: undefined }),
      ...(url && secret ? { automationWebhookSecret: secret } : { automationWebhookSecret: undefined }),
    });
  };

  const sendAutomationTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/automation", { method: "POST" });
      const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      setTestResult(res.ok && data?.ok ? "ok" : "fail");
    } catch {
      setTestResult("fail");
    } finally {
      setTesting(false);
    }
  };

  const saveSizes = () => {
    const clean = (rows: Array<Record<string, string>>) =>
      rows
        .map((r) =>
          Object.fromEntries(
            Object.entries(r).map(([k, v]) => [k, (v ?? "").trim().slice(0, 20)])
          )
        )
        .filter((r) => r.size)
        .slice(0, 12);
    void save("sizes", {
      ...current,
      sizeGuide: {
        tops: clean(sgTops) as StoreSettings["sizeGuide"] extends { tops?: infer T } ? T : never,
        bottoms: clean(sgBottoms) as StoreSettings["sizeGuide"] extends { bottoms?: infer B } ? B : never,
      },
    });
  };

  const saveImages = () => {
    const cleanList = (arr: string[]) => arr.map((s) => s.trim().slice(0, 300));
    const all = [...homeImgs.heroSlides, ...homeImgs.collections, ...homeImgs.lookbook];
    if (all.some((v) => v && !v.startsWith("/") && !v.startsWith("http"))) {
      setError(c.imagesInvalid);
      return;
    }
    void save("images", {
      ...current,
      homeImages: {
        heroSlides: cleanList(homeImgs.heroSlides),
        collections: cleanList(homeImgs.collections),
        lookbook: cleanList(homeImgs.lookbook),
      },
    });
  };

  const sectionCard = (
    id: string,
    title: string,
    hint: string,
    onSave: () => void,
    children: React.ReactNode
  ) => (
    <section key={id} className="mt-6 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
      <h2 className="display text-[17px]">{title}</h2>
      <p className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed text-bone/65">{hint}</p>
      <div className="mt-4">{children}</div>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          disabled={saving === id}
          onClick={onSave}
          className={cx(smallBtn, savedFlash === id && "border-sand/60 text-sand")}
        >
          {savedFlash === id ? c.saved : c.save}
        </button>
      </div>
    </section>
  );

  const textField = (key: string, l: "ar" | "en") => {
    const long = LONG_KEYS.has(key);
    const value = texts[l][key] ?? "";
    const common = {
      value,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setTexts((t) => ({ ...t, [l]: { ...t[l], [key]: e.target.value } })),
      placeholder: STORE_DICTS[l][key as keyof (typeof STORE_DICTS)["ar"]] ?? "",
      className: "field w-full",
      dir: l === "ar" ? ("rtl" as const) : ("ltr" as const),
    };
    return long ? (
      <textarea {...common} rows={2} className="field w-full resize-none" />
    ) : (
      <input {...common} type="text" />
    );
  };

  const textRows = (keys: readonly string[]) =>
    keys.map((key) => (
      <div key={key} className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">
            {c.langAr} · <span dir="ltr">{key}</span>
          </span>
          {textField(key, "ar")}
        </label>
        <label className="block">
          <span className="field-label">
            {c.langEn} · <span dir="ltr">{key}</span>
          </span>
          {textField(key, "en")}
        </label>
      </div>
    ));

  const renderSizeRows = (
    label: string,
    rows: Array<Record<string, string>>,
    setRows: React.Dispatch<React.SetStateAction<Array<Record<string, string>>>>,
    fields: Array<[string, string]>
  ) => (
    <div>
      <p className="field-label">{label}</p>
      <div className="space-y-2">
        {rows.map((row, ri) => (
          <div key={ri} className="flex items-end gap-2">
            {fields.map(([fk, fl]) => (
              <label key={fk} className="block min-w-0 flex-1">
                <span className="field-label">{fl}</span>
                <input
                  type="text"
                  dir="ltr"
                  value={row[fk] ?? ""}
                  onChange={(e) =>
                    setRows((rs) =>
                      rs.map((r, i) => (i === ri ? { ...r, [fk]: e.target.value } : r))
                    )
                  }
                  className="field text-left"
                />
              </label>
            ))}
            <button
              type="button"
              aria-label={c.removeRow}
              onClick={() => setRows((rs) => rs.filter((_, i) => i !== ri))}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-bone/20 text-bone/60 transition hover:border-[#b4543e] hover:text-[#e0a08c]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() =>
          setRows((rs) => [...rs, Object.fromEntries(fields.map(([fk]) => [fk, ""]))])
        }
        className={cx(smallBtn, "mt-3")}
      >
        + {c.addRow}
      </button>
    </div>
  );

  return (
    <div>
      {error && (
        <p className="mt-6 rounded-[3px] border border-[#b4543e]/50 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] text-[#e0a08c]">
          {error}
        </p>
      )}

      {sectionCard("fees", c.feesTitle, c.feesHint, saveFees, (
        <div className="grid gap-4 sm:grid-cols-3">
          {(
            [
              ["shippingFlat", c.shippingFlat],
              ["freeShippingThreshold", c.freeShippingThreshold],
              ["codFee", c.codFee],
              ["exchangeFee", c.exchangeFee],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block">
              <span className="field-label">{label}</span>
              <input
                type="number"
                min={0}
                dir="ltr"
                value={fees[key]}
                onChange={(e) => setFees((f) => ({ ...f, [key]: e.target.value }))}
                className="field num text-left tabular-nums"
              />
            </label>
          ))}
          <div className="sm:col-span-3">
            <p className="field-label">
              {lang === "ar" ? "الشحن حسب المنطقة (ج.م)" : "Shipping by zone (EGP)"}
            </p>
            <div className="mt-1 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {SHIPPING_ZONE_ORDER.map((z) => (
                <label key={z} className="block">
                  <span className="text-[10px] text-bone/70">{SHIPPING_ZONE_LABELS[z][lang]}</span>
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    value={zones[z] ?? ""}
                    placeholder={String(initial.shippingFlat)}
                    onChange={(e) => setZones((prev) => ({ ...prev, [z]: e.target.value }))}
                    className="field num mt-1 text-left tabular-nums"
                  />
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-bone/60">
              {lang === "ar"
                ? "الشحن بيتحسب للعميل حسب محافظته من الجدول ده. فاضي = الشحن العادي. جدول Telegraph المرشح: القاهرة والجيزة ٧٦ · الإسكندرية ٩٠ · الدلتا والقناة ٩٠ · الصعيد ١٢٨ · نائية ١٩٢."
                : "Customers are charged the zone rate for their governorate. Empty = the standard fee. Candidate Telegraph rates: Cairo & Giza 76 · Alexandria 90 · Delta & Canal 90 · Upper Egypt 128 · remote 192."}
            </p>
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 sm:col-span-3">
            <input
              type="checkbox"
              checked={paused}
              onChange={(e) => setPaused(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#b4543e]"
            />
            <span>
              <span className="block text-[11.5px] text-bone/85">{c.pauseLabel}</span>
              <span className="mt-0.5 block text-[10px] leading-relaxed text-bone/70">{c.pauseHint}</span>
            </span>
          </label>
        </div>
      ))}

      {sectionCard("wallet", c.walletTitle, c.walletHint, saveWallet, (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">{c.walletNumber}</span>
            <input
              type="text"
              inputMode="tel"
              dir="ltr"
              value={wallet.number}
              onChange={(e) => setWallet((w) => ({ ...w, number: e.target.value }))}
              placeholder="01112345678"
              className="field text-left"
            />
            <span className="mt-1 block text-[10px] leading-relaxed text-bone/70">
              {c.walletNumberHint}
            </span>
          </label>
          <label className="block">
            <span className="field-label">{c.walletName}</span>
            <input
              type="text"
              value={wallet.name}
              onChange={(e) => setWallet((w) => ({ ...w, name: e.target.value }))}
              placeholder="TARVO"
              className="field"
            />
            <span className="mt-1 block text-[10px] leading-relaxed text-bone/70">
              {c.walletNameHint}
            </span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 sm:col-span-2">
            <input
              type="checkbox"
              checked={wallet.enabled}
              onChange={(e) => setWallet((w) => ({ ...w, enabled: e.target.checked }))}
              className="h-4 w-4 accent-[#c9ad8b]"
            />
            <span className="text-[11.5px] text-bone/75">{c.walletEnabledLabel}</span>
          </label>
        </div>
      ))}

      {sectionCard("socials", c.socialsTitle, c.socialsHint, saveSocials, (
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="field-label">{c.whatsapp}</span>
            <input
              type="text"
              inputMode="tel"
              dir="ltr"
              value={socials.whatsapp}
              onChange={(e) => setSocials((s) => ({ ...s, whatsapp: e.target.value }))}
              placeholder="201104436579"
              className="field text-left"
            />
            <span className="mt-1 block text-[10px] leading-relaxed text-bone/70">{c.whatsappHint}</span>
          </label>
          <label className="block">
            <span className="field-label">{c.instagram}</span>
            <input
              type="text"
              dir="ltr"
              value={socials.instagram}
              onChange={(e) => setSocials((s) => ({ ...s, instagram: e.target.value }))}
              placeholder="tarvo_eg"
              className="field text-left"
            />
            <span className="mt-1 block text-[10px] leading-relaxed text-bone/70">{c.instagramHint}</span>
          </label>
          <label className="block">
            <span className="field-label">{c.facebook}</span>
            <input
              type="text"
              dir="ltr"
              value={socials.facebook}
              onChange={(e) => setSocials((s) => ({ ...s, facebook: e.target.value }))}
              placeholder="61597059798"
              className="field text-left"
            />
            <span className="mt-1 block text-[10px] leading-relaxed text-bone/70">{c.facebookHint}</span>
          </label>
        </div>
      ))}

      {sectionCard("bar", c.barTitle, c.barHint, () => saveTexts(BAR_KEYS), (
        <div className="space-y-4">{textRows(BAR_KEYS)}</div>
      ))}

      {sectionCard(
        "texts",
        c.textsTitle,
        c.textsHint,
        () => saveTexts(EDITABLE_TEXT_KEYS.filter((k) => !BAR_KEYS.includes(k as (typeof BAR_KEYS)[number]))),
        <div className="space-y-4">
          {textRows(EDITABLE_TEXT_KEYS.filter((k) => !BAR_KEYS.includes(k as (typeof BAR_KEYS)[number])))}
        </div>
      )}

      {sectionCard("sizes", c.sizesTitle, c.sizesHint, saveSizes, (
        <div className="grid gap-6 lg:grid-cols-2">
          {renderSizeRows(c.topsLabel, sgTops, setSgTops, [
            ["size", c.colSize],
            ["chest", c.colChest],
            ["length", c.colLength],
          ])}
          {renderSizeRows(c.bottomsLabel, sgBottoms, setSgBottoms, [
            ["size", c.colSize],
            ["waist", c.colWaist],
            ["hip", c.colHip],
            ["inseam", c.colInseam],
          ])}
        </div>
      ))}

      {sectionCard("images", c.imagesTitle, c.imagesHint, saveImages, (
        <div className="space-y-5">
          {(
            [
              ["heroSlides", c.heroImg, DEFAULT_HERO_IMGS],
              ["collections", c.collImg, DEFAULT_COLL_IMGS],
              ["lookbook", c.lookImg, DEFAULT_LOOK_IMGS],
            ] as const
          ).map(([key, label, defaults]) => (
            <div key={key}>
              <p className="field-label">{label}</p>
              <div className="space-y-2">
                {homeImgs[key].map((v, i) => (
                  <label key={i} className="block">
                    <span className="field-label">
                      {label} {i + 1}
                    </span>
                    <input
                      type="text"
                      dir="ltr"
                      value={v}
                      placeholder={defaults[i]}
                      onChange={(e) =>
                        setHomeImgs((s) => ({
                          ...s,
                          [key]: s[key].map((x, xi) => (xi === i ? e.target.value : x)),
                        }))
                      }
                      className="field text-left"
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}

      {sectionCard("policies", c.policiesTitle, c.policiesHint, savePolicies, (
        <div className="space-y-6">
          {basePolicies.map((bp) => {
            const d = polDraft[bp.slug];
            if (!d) return null;
            const label = lang === "ar" ? bp.title.ar : bp.title.en;
            const patchSection = (
              si: number,
              patch: Partial<(typeof d.sections)[number]>
            ) =>
              setPolDraft((prev) => ({
                ...prev,
                [bp.slug]: {
                  ...prev[bp.slug],
                  sections: prev[bp.slug].sections.map((s, i) =>
                    i === si ? { ...s, ...patch } : s
                  ),
                },
              }));
            return (
              <div key={bp.slug} className="rounded-[3px] border border-bone/12 p-4">
                <p className="field-label !mb-3">{label}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="field-label">
                      {c.introLabel} · {c.langAr}
                    </span>
                    <textarea
                      rows={3}
                      value={d.introAr}
                      onChange={(e) =>
                        setPolDraft((prev) => ({
                          ...prev,
                          [bp.slug]: { ...prev[bp.slug], introAr: e.target.value },
                        }))
                      }
                      className="field w-full resize-none"
                    />
                  </label>
                  <label className="block">
                    <span className="field-label">
                      {c.introLabel} · {c.langEn}
                    </span>
                    <textarea
                      rows={3}
                      dir="ltr"
                      value={d.introEn}
                      onChange={(e) =>
                        setPolDraft((prev) => ({
                          ...prev,
                          [bp.slug]: { ...prev[bp.slug], introEn: e.target.value },
                        }))
                      }
                      className="field w-full resize-none text-left"
                    />
                  </label>
                </div>
                <div className="mt-4 space-y-4">
                  {d.sections.map((s, si) => (
                    <div key={si} className="border-t border-bone/10 pt-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="field-label !mb-0">{c.sectionTitleLabel}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPolDraft((prev) => ({
                              ...prev,
                              [bp.slug]: {
                                ...prev[bp.slug],
                                sections: prev[bp.slug].sections.filter((_, i) => i !== si),
                              },
                            }))
                          }
                          className="text-[10px] text-bone/70 underline underline-offset-4 transition hover:text-[#e0a08c]"
                        >
                          {c.removeSection}
                        </button>
                      </div>
                      <div className="mt-2 grid gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          value={s.titleAr}
                          onChange={(e) => patchSection(si, { titleAr: e.target.value })}
                          placeholder={c.langAr}
                          className="field"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={s.titleEn}
                          onChange={(e) => patchSection(si, { titleEn: e.target.value })}
                          placeholder={c.langEn}
                          className="field text-left"
                        />
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="field-label">
                            {c.bodyLabel} · {c.langAr}
                          </span>
                          <textarea
                            rows={4}
                            value={s.bodyAr}
                            onChange={(e) => patchSection(si, { bodyAr: e.target.value })}
                            className="field w-full resize-none"
                          />
                        </label>
                        <label className="block">
                          <span className="field-label">
                            {c.bodyLabel} · {c.langEn}
                          </span>
                          <textarea
                            rows={4}
                            dir="ltr"
                            value={s.bodyEn}
                            onChange={(e) => patchSection(si, { bodyEn: e.target.value })}
                            className="field w-full resize-none text-left"
                          />
                        </label>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="field-label">
                            {c.pointsLabel} · {c.langAr}
                          </span>
                          <textarea
                            rows={2}
                            value={s.pointsAr}
                            onChange={(e) => patchSection(si, { pointsAr: e.target.value })}
                            className="field w-full resize-none"
                          />
                        </label>
                        <label className="block">
                          <span className="field-label">
                            {c.pointsLabel} · {c.langEn}
                          </span>
                          <textarea
                            rows={2}
                            dir="ltr"
                            value={s.pointsEn}
                            onChange={(e) => patchSection(si, { pointsEn: e.target.value })}
                            className="field w-full resize-none text-left"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPolDraft((prev) => ({
                      ...prev,
                      [bp.slug]: {
                        ...prev[bp.slug],
                        sections: [
                          ...prev[bp.slug].sections,
                          { titleAr: "", titleEn: "", bodyAr: "", bodyEn: "", pointsAr: "", pointsEn: "" },
                        ],
                      },
                    }))
                  }
                  className={cx(smallBtn, "mt-4")}
                >
                  + {c.addSection}
                </button>
              </div>
            );
          })}
        </div>
      ))}

      {sectionCard("faq", c.faqTitle, c.faqHint, saveFaq, (
        <div className="space-y-4">
          {faqDraft.map((row, ri) => (
            <div key={ri} className="rounded-[3px] border border-bone/12 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="field-label !mb-0">{c.questionLabel}</span>
                <button
                  type="button"
                  onClick={() => setFaqDraft((rows) => rows.filter((_, i) => i !== ri))}
                  className="text-[10px] text-bone/70 underline underline-offset-4 transition hover:text-[#e0a08c]"
                >
                  {c.removeFaq}
                </button>
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={row.qAr}
                  onChange={(e) =>
                    setFaqDraft((rows) => rows.map((r, i) => (i === ri ? { ...r, qAr: e.target.value } : r)))
                  }
                  placeholder={c.langAr}
                  className="field"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={row.qEn}
                  onChange={(e) =>
                    setFaqDraft((rows) => rows.map((r, i) => (i === ri ? { ...r, qEn: e.target.value } : r)))
                  }
                  placeholder={c.langEn}
                  className="field text-left"
                />
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">
                    {c.answerLabel} · {c.langAr}
                  </span>
                  <textarea
                    rows={3}
                    value={row.aAr}
                    onChange={(e) =>
                      setFaqDraft((rows) => rows.map((r, i) => (i === ri ? { ...r, aAr: e.target.value } : r)))
                    }
                    className="field w-full resize-none"
                  />
                </label>
                <label className="block">
                  <span className="field-label">
                    {c.answerLabel} · {c.langEn}
                  </span>
                  <textarea
                    rows={3}
                    dir="ltr"
                    value={row.aEn}
                    onChange={(e) =>
                      setFaqDraft((rows) => rows.map((r, i) => (i === ri ? { ...r, aEn: e.target.value } : r)))
                    }
                    className="field w-full resize-none text-left"
                  />
                </label>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setFaqDraft((rows) => [...rows, { qAr: "", qEn: "", aAr: "", aEn: "" }])
            }
            className={smallBtn}
          >
            + {c.addFaq}
          </button>
        </div>
      ))}

      {sectionCard("materials", c.materialsTitle, c.materialsHint, saveMaterials, (
        <div className="space-y-3">
          {matDraft.map((row, ri) => (
            <div key={ri} className="flex flex-wrap items-end gap-2">
              <label className="block min-w-[140px] flex-1">
                <span className="field-label">{c.langAr}</span>
                <input
                  type="text"
                  value={row.nameAr}
                  onChange={(e) =>
                    setMatDraft((rows) => rows.map((r, i) => (i === ri ? { ...r, nameAr: e.target.value } : r)))
                  }
                  className="field"
                />
              </label>
              <label className="block min-w-[140px] flex-1">
                <span className="field-label">{c.langEn}</span>
                <input
                  type="text"
                  dir="ltr"
                  value={row.nameEn}
                  onChange={(e) =>
                    setMatDraft((rows) => rows.map((r, i) => (i === ri ? { ...r, nameEn: e.target.value } : r)))
                  }
                  className="field text-left"
                />
              </label>
              <label className="block w-28">
                <span className="field-label">{c.matSpec}</span>
                <input
                  type="text"
                  dir="ltr"
                  value={row.spec}
                  onChange={(e) =>
                    setMatDraft((rows) => rows.map((r, i) => (i === ri ? { ...r, spec: e.target.value } : r)))
                  }
                  className="field text-left"
                />
              </label>
              <label className="block w-24">
                <span className="field-label">{c.matColor}</span>
                <input
                  type="color"
                  value={row.hex}
                  onChange={(e) =>
                    setMatDraft((rows) => rows.map((r, i) => (i === ri ? { ...r, hex: e.target.value } : r)))
                  }
                  className="field h-[44px] w-full cursor-pointer p-1"
                />
              </label>
              <button
                type="button"
                aria-label={c.removeRow}
                onClick={() => setMatDraft((rows) => rows.filter((_, i) => i !== ri))}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-bone/20 text-bone/60 transition hover:border-[#b4543e] hover:text-[#e0a08c]"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setMatDraft((rows) => [...rows, { nameAr: "", nameEn: "", spec: "", hex: "#c9ad8b" }])
            }
            className={smallBtn}
          >
            + {c.addRow}
          </button>
        </div>
      ))}

      {sectionCard("automation", c.automationTitle, c.automationHint, saveAutomation, (
        <div className="space-y-4">
          <label className="block">
            <span className="field-label">{c.automationUrl}</span>
            <input
              type="url"
              dir="ltr"
              value={automation.url}
              onChange={(e) => {
                setAutomation((a) => ({ ...a, url: e.target.value }));
                setTestResult(null);
              }}
              placeholder="https://…"
              className="field text-left"
            />
            <span className="mt-1 block text-[10.5px] leading-relaxed text-bone/70">
              {c.automationUrlHint}
            </span>
          </label>
          <label className="block">
            <span className="field-label">{c.automationSecret}</span>
            <input
              type="text"
              dir="ltr"
              value={automation.secret}
              onChange={(e) => setAutomation((a) => ({ ...a, secret: e.target.value }))}
              className="field text-left"
            />
            <span className="mt-1 block text-[10.5px] leading-relaxed text-bone/70">
              {c.automationSecretHint}
            </span>
          </label>
          <p className="text-[11px] leading-relaxed text-bone/55" dir="ltr" style={{ textAlign: "start" }}>
            {c.automationEvents}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={testing}
              onClick={() => void sendAutomationTest()}
              className={cx(smallBtn, testing && "opacity-40")}
            >
              {c.automationTest}
            </button>
            {testResult === "ok" && <span className="text-[11px] text-sand">{c.automationTestOk}</span>}
            {testResult === "fail" && (
              <span className="text-[11px] text-[#e0a08c]">{c.automationTestFail}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
