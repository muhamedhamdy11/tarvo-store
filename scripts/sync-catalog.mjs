// One-off build step: replace the production catalog products/categories with
// the current Collection 001 seed. Runs during a single Vercel deployment
// build, then this folder is removed. Settings (wallet, fees) and promos stay.
import { readFile } from "node:fs/promises";

const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!url || !key) {
  console.log("[sync-catalog] supabase env missing on this build, skipping");
  process.exit(0);
}
const { products, categories } = JSON.parse(
  await readFile(new URL("./new-catalog.json", import.meta.url), "utf8")
);
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const res = await fetch(`${url}/rest/v1/catalog?id=eq.main&select=data`, { headers });
if (!res.ok) {
  console.log("[sync-catalog] read failed", res.status);
  process.exit(1);
}
const rows = await res.json();
if (!Array.isArray(rows) || !rows.length) {
  console.log("[sync-catalog] catalog row missing");
  process.exit(1);
}
const data = rows[0].data || {};
const patch = await fetch(`${url}/rest/v1/catalog?id=eq.main`, {
  method: "PATCH",
  headers: { ...headers, Prefer: "return=minimal" },
  body: JSON.stringify({
    data: { ...data, products, categories },
    updated_at: new Date().toISOString(),
  }),
});
console.log("[sync-catalog] patch status", patch.status, "products", products.length);
if (!patch.ok) process.exit(1);
