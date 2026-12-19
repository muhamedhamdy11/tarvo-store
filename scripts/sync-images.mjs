// One-off build step: tidy the production catalog metadata for the image refresh.
// 1. Replaces any dashboard-pinned "look-03.jpg" (hijab model photo) in homeImages
//    with the real crewneck photo.
// 2. Refreshes the crewneck imageAlt so it no longer says "colour card".
// Settings (wallet, fees), promos and prices stay untouched. Removed after one deploy.
const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!url || !key) {
  console.log("[sync-images] supabase env missing on this build, skipping");
  process.exit(0);
}
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const res = await fetch(`${url}/rest/v1/catalog?id=eq.main&select=data`, { headers });
if (!res.ok) {
  console.log("[sync-images] read failed", res.status);
  process.exit(1);
}
const rows = await res.json();
if (!Array.isArray(rows) || !rows.length) {
  console.log("[sync-images] catalog row missing");
  process.exit(1);
}
const data = rows[0].data || {};
const REPLACEMENT = "/media/p-crewneck.jpg";

const settings = data.settings && typeof data.settings === "object" ? { ...data.settings } : {};
const homeImages =
  settings.homeImages && typeof settings.homeImages === "object" ? { ...settings.homeImages } : null;
console.log("[sync-images] homeImages before:", JSON.stringify(homeImages));
let settingsChanged = false;
if (homeImages) {
  for (const k of ["heroSlides", "collections", "lookbook"]) {
    if (!Array.isArray(homeImages[k])) continue;
    homeImages[k] = homeImages[k].map((v) => {
      if (typeof v === "string" && /look-03(\.\w+)?(\?|$)/i.test(v)) {
        settingsChanged = true;
        return REPLACEMENT;
      }
      return v;
    });
  }
  settings.homeImages = homeImages;
}

let productsChanged = false;
let products = Array.isArray(data.products) ? data.products : [];
products = products.map((p) => {
  if (!p || typeof p !== "object") return p;
  if (p.id === "cr-01") {
    productsChanged = true;
    return {
      ...p,
      imageAlt: {
        en: "Black TARVO crewneck sweatshirt on a warm studio backdrop",
        ar: "سويتشيرت كرو نك TARVO أسود على خلفية استوديو دافئة",
      },
    };
  }
  return p;
});

console.log(
  "[sync-images] products:",
  JSON.stringify(
    products.map((p) => ({
      id: p?.id,
      image: p?.image,
      colorGalleries: p?.colorGalleries,
    }))
  )
);
console.log("[sync-images] homeImages after:", JSON.stringify(homeImages));
console.log("[sync-images] changed settings:", settingsChanged, "products:", productsChanged);

if (settingsChanged || productsChanged) {
  const nextSettings = settingsChanged ? { ...settings, homeImages } : data.settings;
  const patch = await fetch(`${url}/rest/v1/catalog?id=eq.main`, {
    method: "PATCH",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify({
      data: { ...data, products, settings: nextSettings },
      updated_at: new Date().toISOString(),
    }),
  });
  console.log("[sync-images] patch status", patch.status);
  if (!patch.ok) process.exit(1);
} else {
  console.log("[sync-images] nothing to patch");
}
