// One-off build step for the production catalog (Supabase `catalog.main`):
// 1. Trim the legacy " للجنسين" suffix from the Arabic product names.
// 2. Replace the old seed copy that carried unverified claims (100% cotton,
//    320/300 gsm, double-layer hood, model heights) with the plain
//    "cotton-rich brushed fleece" copy used by lib/data.ts.
// 3. Refresh each product's alt text to match the owner's studio photos.
// Prices, stock, colours, photos, sizes, gender, settings, promos and
// everything else stay untouched. Safe to run repeatedly.
const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
if (!url || !key) {
  console.log("[sync-names] supabase env missing on this build, skipping");
  process.exit(0);
}
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const res = await fetch(`${url}/rest/v1/catalog?id=eq.main&select=data`, { headers });
if (!res.ok) {
  console.log("[sync-names] read failed", res.status);
  process.exit(1);
}
const rows = await res.json();
if (!Array.isArray(rows) || !rows.length) {
  console.log("[sync-names] catalog row missing");
  process.exit(1);
}
const data = rows[0].data || {};
const products = Array.isArray(data.products) ? data.products : [];

const SAFE_COPY = {
  "hd-01": {
    subtitle: { en: "Brushed fleece", ar: "فليس مدبّر" },
    imageAlt: {
      en: "Black TARVO hoodie on a hanger against a warm studio wall",
      ar: "هودي TARVO أسود معلّق على شماعة على حيطة استوديو دافئة",
    },
    story: {
      en: "The piece the collection is built around. Soft brushed fleece, an easy oversized shape, and a hood you can pull up when the breeze picks up — made to be worn on repeat.",
      ar: "القطعة اللي الكولكشن كله اتبنى حواليها. فليس مدبّر ناعم، وقصّة أوفرسايز مريحة، وقبعة تطلعها لو الجو برد — معمولة تتلبس غسلة ورا غسلة.",
    },
    fit: {
      en: "Oversized unisex fit. Take your usual size, or one down for a closer fit.",
      ar: "قصّة أوفرسايز يونيسكس. خد مقاسك المعتاد، أو مقاس أقل لو عايز شكل أقرب للجسم.",
    },
    fabric: { en: "Cotton-rich brushed fleece", ar: "فليس مدبّر غني بالقطن" },
    care: {
      en: "Cold wash inside out. Do not tumble dry. Low iron.",
      ar: "غسيل بارد على الوش التاني. ممنوع النشّاف. كوي بحرارة هادية.",
    },
    details: [
      { en: "Hood with adjustable drawcord", ar: "قبعة بدروستربج يتظبط" },
      { en: "Ribbed cuffs and hem", ar: "ريـب في الكم والوسط" },
      { en: "Oversized relaxed fit", ar: "قصّة أوفرسايز مريحة" },
      { en: "TARVO logo detail", ar: "تفصيلة لوجو TARVO" },
    ],
  },
  "hz-01": {
    subtitle: { en: "Brushed fleece", ar: "فليس مدبّر" },
    imageAlt: {
      en: "Cream TARVO half-zip sweatshirt on a neutral studio backdrop",
      ar: "سويتشيرت TARVO نص سوستة كريمي على خلفية استوديو هادية",
    },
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
  },
  "cr-01": {
    subtitle: { en: "Brushed fleece", ar: "فليس مدبّر" },
    imageAlt: {
      en: "Black TARVO crewneck sweatshirt on a concrete studio backdrop",
      ar: "سويتشيرت كرو نك TARVO أسود على خلفية استوديو خرسانية",
    },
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
  },
  "sw-01": {
    subtitle: { en: "Brushed fleece", ar: "فليس مدبّر" },
    imageAlt: {
      en: "Grey wide-leg TARVO sweatpants on a hanger against a warm studio wall",
      ar: "بنطلون سويت TARVO واسع رمادي معلّق على شماعة على حيطة استوديو دافئة",
    },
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
  },
};

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let changed = false;
const next = products.map((p) => {
  if (!p || typeof p !== "object") return p;
  const copy = SAFE_COPY[p.id];
  if (!copy) return p;

  const updated = { ...p };
  let prodChanged = false;
  const set = (key, value) => {
    if (!same(updated[key], value)) {
      updated[key] = value;
      prodChanged = true;
    }
  };

  const ar = typeof p.name?.ar === "string" ? p.name.ar : "";
  const cleaned = ar.replace(/\s*للجنسين\s*$/, "").trim();
  if (cleaned && cleaned !== ar) {
    updated.name = { ...p.name, ar: cleaned };
    prodChanged = true;
  }

  for (const key of ["subtitle", "imageAlt", "story", "fit", "fabric", "care", "details"]) {
    set(key, copy[key]);
  }
  // Old seed carried per-product model height/measurements; drop them.
  if ("modelFit" in updated) {
    delete updated.modelFit;
    prodChanged = true;
  }

  if (!prodChanged) return p;
  changed = true;
  return updated;
});

console.log("[sync-names] scanned products:", products.length);
console.log(
  "[sync-names] ids:",
  JSON.stringify(products.map((p) => ({ id: p?.id, ar: p?.name?.ar })))
);

if (changed) {
  const patch = await fetch(`${url}/rest/v1/catalog?id=eq.main`, {
    method: "PATCH",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify({
      data: { ...data, products: next },
      updated_at: new Date().toISOString(),
    }),
  });
  console.log("[sync-names] patched catalog, status", patch.status);
  if (!patch.ok) {
    console.log("[sync-names] patch failed:", (await patch.text()).slice(0, 300));
    process.exit(1);
  }
} else {
  console.log("[sync-names] catalog copy already up to date");
}
