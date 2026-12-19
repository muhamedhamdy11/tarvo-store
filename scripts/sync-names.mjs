// One-off build step: trim the " للجنسين" suffix from the Arabic product names
// stored in the production catalog (English names never carried it) and refresh
// the product alt text so it matches the new owner photos.
// Prices, stock, settings, promos and everything else stay untouched.
const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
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

const ALT = {
  "hd-01": {
    en: "Black heavyweight TARVO hoodie on a warm studio backdrop",
    ar: "هودي TARVO قطن ثقيل أسود على خلفية استوديو دافئة",
  },
  "hz-01": {
    en: "Cream TARVO half-zip sweatshirt on a warm studio backdrop",
    ar: "سويتشيرت TARVO نص سوستة كريمي على خلفية استوديو دافئة",
  },
  "cr-01": {
    en: "Black TARVO crewneck sweatshirt on a warm studio backdrop",
    ar: "سويتشيرت كرو نك TARVO أسود على خلفية استوديو دافئة",
  },
  "sw-01": {
    en: "Grey wide-leg TARVO sweatpants on a warm studio backdrop",
    ar: "بنطلون TARVO سويت واسع رمادي على خلفية استوديو دافئة",
  },
};

let changed = false;
const next = products.map((p) => {
  if (!p || typeof p !== "object") return p;
  const ar = typeof p.name?.ar === "string" ? p.name.ar : "";
  const cleaned = ar.replace(/\s*للجنسين\s*$/, "").trim();
  const alt = ALT[p.id];
  const nameChanged = cleaned && cleaned !== ar;
  const altChanged =
    alt && (p.imageAlt?.en !== alt.en || p.imageAlt?.ar !== alt.ar);
  if (!nameChanged && !altChanged) return p;
  changed = true;
  return {
    ...p,
    ...(nameChanged ? { name: { ...p.name, ar: cleaned } } : {}),
    ...(altChanged ? { imageAlt: alt } : {}),
  };
});

console.log(
  "[sync-names] before:",
  JSON.stringify(products.map((p) => ({ id: p?.id, ar: p?.name?.ar })))
);
console.log(
  "[sync-names] after:",
  JSON.stringify(next.map((p) => ({ id: p?.id, ar: p?.name?.ar })))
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
  console.log("[sync-names] patch status", patch.status);
  if (!patch.ok) process.exit(1);
} else {
  console.log("[sync-names] nothing to patch");
}
