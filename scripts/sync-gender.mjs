// One-off build step: mark all four Collection 001 products as "unisex" in the
// production catalog (Supabase `catalog.main`) so they appear under both the
// Men and Women shop filters (and under Unisex). Everything else is preserved.
const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
if (!url || !key) {
  console.log("[sync-gender] supabase env missing on this build, skipping");
  process.exit(0);
}
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const res = await fetch(`${url}/rest/v1/catalog?id=eq.main&select=data`, { headers });
if (!res.ok) {
  console.log("[sync-gender] read failed", res.status);
  process.exit(1);
}
const rows = await res.json();
if (!Array.isArray(rows) || !rows.length) {
  console.log("[sync-gender] catalog row missing");
  process.exit(1);
}
const data = rows[0].data || {};
const products = Array.isArray(data.products) ? data.products : [];
const IDS = new Set(["hd-01", "hz-01", "cr-01", "sw-01"]);
let changed = false;
const next = products.map((p) => {
  if (!p || typeof p !== "object" || !IDS.has(p.id) || p.gender === "unisex") return p;
  changed = true;
  return { ...p, gender: "unisex" };
});
console.log("[sync-gender] before:", JSON.stringify(products.map((p) => ({ id: p?.id, gender: p?.gender }))));
if (!changed) {
  console.log("[sync-gender] already up to date");
  process.exit(0);
}
const patch = await fetch(`${url}/rest/v1/catalog?id=eq.main`, {
  method: "PATCH",
  headers: { ...headers, Prefer: "return=minimal" },
  body: JSON.stringify({ data: { ...data, products: next }, updated_at: new Date().toISOString() }),
});
console.log("[sync-gender] patch status", patch.status);
if (!patch.ok) {
  console.log("[sync-gender] patch failed:", (await patch.text()).slice(0, 300));
  process.exit(1);
}
console.log("[sync-gender] after:", JSON.stringify(next.map((p) => ({ id: p?.id, gender: p?.gender }))));
