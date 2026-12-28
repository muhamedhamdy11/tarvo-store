import os from "node:os";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import {
  CATEGORIES,
  DEFAULT_PROMOS,
  DEFAULT_PROTECTION,
  DEFAULT_SETTINGS,
  EDITABLE_TEXT_KEYS,
  MAX_COLOR_PHOTOS,
  PRODUCTS,
  type CategoryDef,
  type Product,
  type PromoDef,
  type ProtectionConfig,
  type StoreSettings,
} from "@/lib/data";
import { normalizeBlacklistEntry } from "@/lib/orders/phone";
import { normalizeWalletNumber } from "@/lib/manual-wallet";

/**
 * Catalog store (products, storefront categories and promo codes — all
 * managed from the admin dashboard).
 *
 * Same dual-backend pattern as lib/orders/store.ts:
 * - Supabase (production): a single `catalog` row (id "main") holding
 *   { products, categories, promos } as JSON. See supabase/schema.sql.
 * - Local file fallback: `.data/catalog.json` for development.
 *
 * Falls back to the seed catalogue in lib/data.ts whenever storage is
 * unreachable or empty, so the storefront never breaks.
 */

const DATA_DIR =
  process.env.ORDERS_DIR ||
  (process.env.VERCEL ? path.join(os.tmpdir(), "tarvo-data") : path.join(process.cwd(), ".data"));
const FILE = path.join(DATA_DIR, "catalog.json");

const SUPABASE_URL = process.env.SUPABASE_URL?.trim() || "";
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
const useSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export type CatalogState = {
  products: Product[];
  categories: CategoryDef[];
  promos: PromoDef[];
  settings: StoreSettings;
};

function cloneSeed(): Product[] {
  return JSON.parse(JSON.stringify(PRODUCTS)) as Product[];
}

function cloneSeedCategories(): CategoryDef[] {
  // The built-in "all" filter is rendered by the shop itself, never stored.
  return (JSON.parse(JSON.stringify(CATEGORIES)) as CategoryDef[]).filter(
    (c) => c.key !== "all"
  );
}

function cloneSeedPromos(): PromoDef[] {
  return JSON.parse(JSON.stringify(DEFAULT_PROMOS)) as PromoDef[];
}

function str(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function bi(value: unknown, fallback = ""): { en: string; ar: string } {
  if (!value || typeof value !== "object") return { en: fallback, ar: fallback };
  const o = value as Record<string, unknown>;
  return {
    en: str(o.en, 800) || fallback,
    ar: str(o.ar, 800) || fallback,
  };
}

const GENDERS = ["men", "women", "unisex"];
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;

function cleanImagePath(value: unknown): string {
  const v = str(value, 300);
  return /^(\/|https?:\/\/)/.test(v) ? v : "";
}

/** Whitelist-sanitise an untrusted catalog payload into valid Products. */
export function sanitizeProducts(input: unknown): Product[] {
  if (!Array.isArray(input)) throw new Error("products must be an array");
  const seen = new Set<string>();
  const out: Product[] = [];

  for (const raw of input.slice(0, 60)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const id = str(r.id, 40);
    const slug = str(r.slug, 80);
    if (!id || !slug || seen.has(id)) continue;
    seen.add(id);

    const seed = PRODUCTS.find((p) => p.id === id);
    const price = Math.max(0, Math.round(Number(r.price) || 0));
    const costPrice = Math.max(0, Number(r.costPrice) || 0);
    const compareRaw = Number(r.compareAt);
    const compareAt =
      Number.isFinite(compareRaw) && compareRaw > price
        ? Math.round(compareRaw)
        : undefined;

    const sizesRaw = Array.isArray(r.sizes) ? r.sizes : [];
    const sizes = [...new Set(sizesRaw.map((s) => str(s, 20)).filter(Boolean))];

    const colorsRaw = Array.isArray(r.colors) ? r.colors : [];
    const colors = colorsRaw
      .map((c) => {
        const o = (c && typeof c === "object" ? c : {}) as Record<string, unknown>;
        const hex = str(o.hex, 10);
        const stockRaw =
          o.stock && typeof o.stock === "object"
            ? (o.stock as Record<string, unknown>)
            : {};
        const stock: Record<string, number> = {};
        for (const [rawSize, rawCount] of Object.entries(stockRaw)) {
          const sizeKey = str(rawSize, 20);
          const count = Math.floor(Number(rawCount));
          if (sizeKey && sizes.includes(sizeKey) && Number.isFinite(count)) {
            stock[sizeKey] = Math.max(0, Math.min(9999, count));
          }
        }
        return {
          name: bi(o.name, ""),
          hex: /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#cccccc",
          ...(Object.keys(stock).length ? { stock } : {}),
        };
      })
      .filter((c) => c.name.en || c.name.ar);

    const detailsRaw = Array.isArray(r.details) ? r.details : [];
    const details = detailsRaw.map((d) => bi(d, "")).filter((d) => d.en || d.ar);

    const soldRaw = Array.isArray(r.soldOutSizes) ? r.soldOutSizes : [];
    const soldOutSizes = soldRaw.map((s) => str(s, 20)).filter((s) => sizes.includes(s));

    // Per-colour photos, aligned with the colors array by index.
    const colorImagesRaw = Array.isArray(r.colorImages) ? r.colorImages : [];
    const colorImages = colorImagesRaw
      .slice(0, 12)
      .map((v) => cleanImagePath(v));
    while (colorImages.length && colorImages[colorImages.length - 1] === "") {
      colorImages.pop();
    }

    // Up to MAX_COLOR_PHOTOS photos per colour. When present, the first
    // photo also fills the legacy colorImages field so older reads keep working.
    const galleriesRaw = Array.isArray(r.colorGalleries) ? r.colorGalleries : [];
    const colorGalleries = galleriesRaw
      .slice(0, 12)
      .map((group) =>
        (Array.isArray(group) ? group : [])
          .slice(0, MAX_COLOR_PHOTOS)
          .map((v) => cleanImagePath(v))
      );
    while (
      colorGalleries.length &&
      !colorGalleries[colorGalleries.length - 1].some(Boolean)
    ) {
      colorGalleries.pop();
    }
    const galleriesFilled = colorGalleries.some((g) => g.some(Boolean));
    const mergedColorImages = galleriesFilled
      ? colorGalleries.map((g) => g.find(Boolean) ?? "")
      : colorImages;
    while (
      mergedColorImages.length &&
      mergedColorImages[mergedColorImages.length - 1] === ""
    ) {
      mergedColorImages.pop();
    }

    const badge = r.badge ? bi(r.badge, "") : undefined;
    const badgeClean = badge && (badge.en || badge.ar) ? badge : undefined;
    const modelFitRaw = r.modelFit ? bi(r.modelFit, "") : undefined;
    const modelFit =
      modelFitRaw && (modelFitRaw.en || modelFitRaw.ar) ? modelFitRaw : undefined;

    const imageRaw = str(r.image, 300);
    const image = /^(\/|https?:\/\/)/.test(imageRaw)
      ? imageRaw
      : seed?.image || "/media/p-hoodie.jpg";

    const categoryRaw = str(r.category, 40).toLowerCase();
    const category = SLUG_RE.test(categoryRaw)
      ? categoryRaw
      : seed?.category || "tops";

    const skuRaw = str(r.sku, 30).toUpperCase().replace(/\s+/g, "-");
    const sku = /^[A-Z0-9][A-Z0-9-]{2,29}$/.test(skuRaw) ? skuRaw : seed?.sku || "";

    out.push({
      id,
      slug,
      ...(sku ? { sku } : {}),
      name: bi(r.name, seed?.name.en || id),
      subtitle: bi(r.subtitle, seed?.subtitle.en || ""),
      price,
      costPrice: costPrice > 0 ? costPrice : undefined,
      ...(compareAt ? { compareAt } : {}),
      category,
      gender: (GENDERS.includes(str(r.gender))
        ? str(r.gender)
        : seed?.gender || "unisex") as Product["gender"],
      colors: colors.length
        ? colors
        : seed?.colors ?? [{ name: { en: "One", ar: "واحد" }, hex: "#cccccc" }],
      ...(colorGalleries.some((g) => g.some(Boolean)) ? { colorGalleries } : {}),
      ...(mergedColorImages.some(Boolean) ? { colorImages: mergedColorImages } : {}),
      sizes: sizes.length ? sizes : seed?.sizes ?? ["One size"],
      image,
      imageAlt: bi(r.imageAlt, seed?.imageAlt.en || ""),
      ...(badgeClean ? { badge: badgeClean } : {}),
      story: bi(r.story, seed?.story.en || ""),
      fit: bi(r.fit, seed?.fit.en || ""),
      ...(modelFit ? { modelFit } : {}),
      fabric: bi(r.fabric, seed?.fabric.en || ""),
      care: bi(r.care, seed?.care.en || ""),
      details,
      drop: str(r.drop, 10) || seed?.drop || "001",
      hidden: r.hidden === true,
      ...(soldOutSizes.length ? { soldOutSizes } : {}),
    });
  }

  if (!out.length) throw new Error("catalog is empty");
  return out;
}

/** Sanitise dashboard-managed categories (the "all" filter is built-in). */
export function sanitizeCategories(input: unknown): CategoryDef[] {
  if (!Array.isArray(input)) return cloneSeedCategories();
  const seen = new Set<string>(["all"]);
  const out: CategoryDef[] = [];
  for (const raw of input.slice(0, 30)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const key = str(r.key, 40).toLowerCase();
    if (!SLUG_RE.test(key) || seen.has(key)) continue;
    const label = bi(r.label, "");
    if (!label.en && !label.ar) continue;
    seen.add(key);
    out.push({ key, label, ...(r.hidden === true ? { hidden: true } : {}) });
  }
  return out.length ? out : cloneSeedCategories().filter((c) => c.key !== "all");
}

function sanitizeFee(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(100000, Math.round(n)) : fallback;
}

/** Merge stored settings over the brand defaults (fees always resolved). */
export function sanitizeSettings(input: unknown): StoreSettings {
  // Nothing stored at all (the seed catalogue, or a deployment with no
  // database) prices the same as the seed defaults. A stored settings object
  // that simply leaves a key out is honoured as written, so a threshold the
  // owner cleared stays off.
  const hasStored = !!input && typeof input === "object";
  const o = hasStored ? (input as Record<string, unknown>) : {};
  const whatsappRaw = typeof o.whatsapp === "string" ? o.whatsapp.replace(/\D/g, "") : "";
  const instagramRaw =
    typeof o.instagram === "string"
      ? o.instagram.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@+/, "").replace(/\/$/, "")
      : "";
  const facebookRaw =
    typeof o.facebook === "string"
      ? o.facebook.trim().replace(/^https?:\/\/(www\.)?facebook\.com\//, "").replace(/\/$/, "")
      : "";
  const automationUrl = (() => {
    if (typeof o.automationWebhookUrl !== "string") return "";
    const raw = o.automationWebhookUrl.trim().slice(0, 500);
    if (!raw) return "";
    try {
      const u = new URL(raw);
      if (u.username || u.password) return "";
      const host = u.hostname.toLowerCase();
      const local = host === "localhost" || host === "127.0.0.1" || host === "::1";
      if (u.protocol === "https:") return u.toString();
      if (u.protocol === "http:" && local) return u.toString();
      return "";
    } catch {
      return "";
    }
  })();
  const automationSecret =
    typeof o.automationWebhookSecret === "string"
      ? o.automationWebhookSecret.replace(/\s+/g, "").slice(0, 120)
      : "";
  const digestEmail =
    typeof o.digestEmail === "string" ? o.digestEmail.trim().toLowerCase().slice(0, 160) : "";
  const protRaw =
    o.protection && typeof o.protection === "object"
      ? (o.protection as Record<string, unknown>)
      : {};
  const protNum = (v: unknown, fallback: number, min: number, max: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  };
  const blacklistRaw = Array.isArray(protRaw.blacklist) ? protRaw.blacklist.slice(0, 500) : [];
  const blacklistSeen = new Set<string>();
  const blacklist: string[] = [];
  for (const entry of blacklistRaw) {
    if (typeof entry !== "string") continue;
    const norm = normalizeBlacklistEntry(entry);
    if (!norm || blacklistSeen.has(norm)) continue;
    blacklistSeen.add(norm);
    blacklist.push(norm);
  }
  const protection: ProtectionConfig = {
    enabled: protRaw.enabled !== false,
    firstOrderCodCap: protNum(protRaw.firstOrderCodCap, DEFAULT_PROTECTION.firstOrderCodCap, 0, 1_000_000),
    highValueCod: protNum(protRaw.highValueCod, DEFAULT_PROTECTION.highValueCod, 0, 1_000_000),
    repeatWindowDays: protNum(protRaw.repeatWindowDays, DEFAULT_PROTECTION.repeatWindowDays, 1, 90),
    repeatThreshold: protNum(protRaw.repeatThreshold, DEFAULT_PROTECTION.repeatThreshold, 2, 20),
    blacklist,
  };
  const textsRaw =
    o.texts && typeof o.texts === "object" ? (o.texts as Record<string, unknown>) : {};
  const pickTexts = (lang: "ar" | "en") => {
    const srcRaw = textsRaw[lang];
    const src =
      srcRaw && typeof srcRaw === "object" ? (srcRaw as Record<string, unknown>) : {};
    const out: Record<string, string> = {};
    for (const key of EDITABLE_TEXT_KEYS) {
      const v = src[key];
      if (typeof v === "string" && v.trim()) out[key] = v.trim().slice(0, 300);
    }
    return out;
  };
  const textsAr = pickTexts("ar");
  const textsEn = pickTexts("en");
  const polRaw =
    o.policies && typeof o.policies === "object"
      ? (o.policies as Record<string, unknown>)
      : {};
  const cleanBi = (v: unknown, max: number) => {
    const src =
      v && typeof v === "object" ? (v as Record<string, unknown>) : {};
    const ar = typeof src.ar === "string" ? src.ar.trim().slice(0, max) : "";
    const en = typeof src.en === "string" ? src.en.trim().slice(0, max) : "";
    return ar || en ? { ar, en } : null;
  };
  const cleanParas = (v: unknown, maxItems: number, maxLen: number) => {
    if (!Array.isArray(v)) return [] as string[];
    return v
      .slice(0, maxItems)
      .map((x) => (typeof x === "string" ? x.trim().slice(0, maxLen) : ""))
      .filter(Boolean);
  };
  const zipParas = (ar: string[], en: string[]) => {
    const n = Math.max(ar.length, en.length);
    return Array.from({ length: n }, (_, i) => ({
      ar: ar[i] ?? "",
      en: en[i] ?? "",
    }));
  };
  const polOut: NonNullable<StoreSettings["policies"]> = {};
  for (const slug of ["shipping", "returns", "privacy", "terms"]) {
    const rawPol = polRaw[slug];
    if (!rawPol || typeof rawPol !== "object") continue;
    const po = rawPol as Record<string, unknown>;
    const intro = cleanBi(po.intro, 2000);
    const secsRaw = Array.isArray(po.sections) ? po.sections.slice(0, 10) : [];
    const sections: Array<{
      title: { ar: string; en: string };
      body: Array<{ ar: string; en: string }>;
      points?: Array<{ ar: string; en: string }>;
    }> = [];
    for (const s of secsRaw) {
      if (!s || typeof s !== "object") continue;
      const so = s as Record<string, unknown>;
      const title = cleanBi(so.title, 120);
      const bodyObj =
        so.body && typeof so.body === "object"
          ? (so.body as Record<string, unknown>)
          : {};
      const body = zipParas(
        cleanParas(bodyObj.ar, 8, 2000),
        cleanParas(bodyObj.en, 8, 2000)
      );
      if (!title && !body.length) continue;
      const ptsObj =
        so.points && typeof so.points === "object"
          ? (so.points as Record<string, unknown>)
          : {};
      const points = zipParas(
        cleanParas(ptsObj.ar, 8, 500),
        cleanParas(ptsObj.en, 8, 500)
      );
      sections.push({
        title: title ?? { ar: "", en: "" },
        body,
        ...(points.some((p) => p.ar || p.en) ? { points } : {}),
      });
    }
    if (intro || sections.length) {
      polOut[slug] = {
        ...(intro ? { intro } : {}),
        ...(sections.length ? { sections } : {}),
      };
    }
  }
  const faqRaw = Array.isArray(o.faq) ? o.faq.slice(0, 12) : [];
  const faqOut: NonNullable<StoreSettings["faq"]> = [];
  for (const item of faqRaw) {
    if (!item || typeof item !== "object") continue;
    const io = item as Record<string, unknown>;
    const q = cleanBi(io.q, 300);
    const a = cleanBi(io.a, 1500);
    if (q && a) faqOut.push({ q, a });
  }
  const matRaw = Array.isArray(o.materials) ? o.materials.slice(0, 12) : [];
  const matOut: NonNullable<StoreSettings["materials"]> = [];
  for (const item of matRaw) {
    if (!item || typeof item !== "object") continue;
    const io = item as Record<string, unknown>;
    const name = cleanBi(io.name, 60);
    if (!name) continue;
    const spec = typeof io.spec === "string" ? io.spec.trim().slice(0, 20) : "";
    const hexRaw = typeof io.hex === "string" ? io.hex.trim() : "";
    const hex = /^#[0-9a-fA-F]{6}$/.test(hexRaw) ? hexRaw : "#c9ad8b";
    matOut.push({ name, spec, hex });
  }
  const sgRaw =
    o.sizeGuide && typeof o.sizeGuide === "object"
      ? (o.sizeGuide as Record<string, unknown>)
      : {};
  const cleanRows = (v: unknown, fields: string[]) => {
    if (!Array.isArray(v)) return [] as Array<Record<string, string>>;
    const out: Array<Record<string, string>> = [];
    for (const row of v.slice(0, 12)) {
      if (!row || typeof row !== "object") continue;
      const r = row as Record<string, unknown>;
      const size = typeof r.size === "string" ? r.size.trim().slice(0, 20) : "";
      if (!size) continue;
      const entry: Record<string, string> = { size };
      for (const f of fields) {
        entry[f] = typeof r[f] === "string" ? (r[f] as string).trim().slice(0, 20) : "";
      }
      out.push(entry);
    }
    return out;
  };
  const sgTops = cleanRows(sgRaw.tops, ["chest", "length"]);
  const sgBottoms = cleanRows(sgRaw.bottoms, ["waist", "inseam", "hip"]);
  const imgRaw =
    o.homeImages && typeof o.homeImages === "object"
      ? (o.homeImages as Record<string, unknown>)
      : {};
  const cleanImgs = (v: unknown, max: number) =>
    Array.isArray(v)
      ? v
          .slice(0, max)
          .map((x) =>
            typeof x === "string" && (x.startsWith("/") || x.startsWith("http"))
              ? x.trim().slice(0, 300)
              : ""
          )
      : [];
  const heroImgs = cleanImgs(imgRaw.heroSlides, 3);
  const collImgs = cleanImgs(imgRaw.collections, 4);
  const lookImgs = cleanImgs(imgRaw.lookbook, 3);
  const walletNumber = normalizeWalletNumber(o.walletNumber);
  const walletName = typeof o.walletName === "string" ? o.walletName.trim().slice(0, 80) : "";
  const freeShipRaw = hasStored
    ? Number(o.freeShippingThreshold)
    : Number(DEFAULT_SETTINGS.freeShippingThreshold);
  const freeShippingThreshold =
    Number.isFinite(freeShipRaw) && freeShipRaw > 0
      ? Math.round(Math.min(freeShipRaw, 1000000))
      : 0;
  const zonesRaw =
    o.shippingZones && typeof o.shippingZones === "object"
      ? (o.shippingZones as Record<string, unknown>)
      : {};
  const shippingZones: StoreSettings["shippingZones"] = {};
  for (const zone of ["cairoGiza", "alexandria", "deltaCanal", "upperEgypt", "remote"] as const) {
    const n = Number(zonesRaw[zone]);
    if (Number.isFinite(n) && n >= 0) shippingZones[zone] = Math.min(100000, Math.round(n));
  }
  return {
    shippingFlat: sanitizeFee(o.shippingFlat, DEFAULT_SETTINGS.shippingFlat),
    codFee: sanitizeFee(o.codFee, DEFAULT_SETTINGS.codFee),
    exchangeFee: sanitizeFee(o.exchangeFee, DEFAULT_SETTINGS.exchangeFee),
    ...(freeShippingThreshold > 0 ? { freeShippingThreshold } : {}),
    ...(Object.keys(shippingZones).length ? { shippingZones } : {}),
    ...(o.orderingPaused === true ? { orderingPaused: true } : {}),
    ...(walletNumber
      ? {
          walletNumber,
          walletEnabled: o.walletEnabled !== false,
          ...(walletName ? { walletName } : {}),
        }
      : {}),
    ...(whatsappRaw.length >= 8 && whatsappRaw.length <= 15 ? { whatsapp: whatsappRaw } : {}),
    ...(instagramRaw && /^[A-Za-z0-9_.]{1,30}$/.test(instagramRaw) ? { instagram: instagramRaw } : {}),
    ...(facebookRaw && /^[A-Za-z0-9_.-]{1,100}$/.test(facebookRaw) ? { facebook: facebookRaw } : {}),
    ...(Object.keys(textsAr).length || Object.keys(textsEn).length
      ? { texts: { ar: textsAr, en: textsEn } }
      : {}),
    ...(sgTops.length || sgBottoms.length
      ? {
          sizeGuide: {
            tops: sgTops as StoreSettings["sizeGuide"] extends { tops?: infer T } ? T : never,
            bottoms: sgBottoms as StoreSettings["sizeGuide"] extends { bottoms?: infer B } ? B : never,
          },
        }
      : {}),
    ...(heroImgs.some(Boolean) || collImgs.some(Boolean) || lookImgs.some(Boolean)
      ? { homeImages: { heroSlides: heroImgs, collections: collImgs, lookbook: lookImgs } }
      : {}),
    ...(Object.keys(polOut).length ? { policies: polOut } : {}),
    ...(faqOut.length ? { faq: faqOut } : {}),
    ...(matOut.length ? { materials: matOut } : {}),
    ...(automationUrl ? { automationWebhookUrl: automationUrl } : {}),
    ...(automationUrl && automationSecret ? { automationWebhookSecret: automationSecret } : {}),
    ...(protection ? { protection } : {}),
    ...(digestEmail && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(digestEmail) ? { digestEmail } : {}),
  };
}

export function sanitizePromos(input: unknown): PromoDef[] {
  if (!Array.isArray(input)) return cloneSeedPromos();
  const seen = new Set<string>();
  const out: PromoDef[] = [];
  for (const raw of input.slice(0, 40)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const code = str(r.code, 24).toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{2,23}$/.test(code) || seen.has(code)) continue;
    seen.add(code);
    const percentRaw = Number(r.percent);
    const percent = Number.isFinite(percentRaw)
      ? Math.max(1, Math.min(90, Math.round(percentRaw)))
      : 0;
    const amountRaw = Number(r.amount);
    const amount =
      Number.isFinite(amountRaw) && amountRaw > 0
        ? Math.min(100000, Math.round(amountRaw))
        : 0;
    // A promo must carry a valid percent or a valid fixed amount;
    // when both are present the amount wins (percent is dropped).
    if (!percent && !amount) continue;
    const minItemsRaw = Number(r.minItems);
    const minItems =
      Number.isFinite(minItemsRaw) && minItemsRaw > 0
        ? Math.min(99, Math.floor(minItemsRaw))
        : undefined;
    const expiresRaw = str(r.expiresAt, 40);
    const expiresAt = expiresRaw && !Number.isNaN(Date.parse(expiresRaw)) ? expiresRaw : undefined;
    const maxUsesRaw = Number(r.maxUses);
    const maxUses =
      Number.isFinite(maxUsesRaw) && maxUsesRaw > 0
        ? Math.floor(maxUsesRaw)
        : undefined;
    const usedCountRaw = Number(r.usedCount);
    const usedCount =
      Number.isFinite(usedCountRaw) && usedCountRaw > 0
        ? Math.floor(usedCountRaw)
        : undefined;
    out.push({
      code,
      ...(amount ? { amount } : { percent }),
      ...(minItems ? { minItems } : {}),
      active: r.active !== false,
      ...(expiresAt ? { expiresAt } : {}),
      ...(maxUses ? { maxUses } : {}),
      ...(usedCount ? { usedCount } : {}),
    });
  }
  return out;
}

export type CatalogMutationResult<T> = { next: CatalogState | null; result: T };

type RawState = { products?: unknown; categories?: unknown; promos?: unknown; settings?: unknown };

type RawVersion = { rev: string | null; updatedAt: string | null };

/**
 * Thrown when a catalog write could not be committed because another writer
 * changed the row first (after all retries) or the store was unreachable.
 */
export class CatalogConflictError extends Error {
  constructor(message = "catalog_conflict") {
    super(message);
    this.name = "CatalogConflictError";
  }
}

function stateFromRaw(raw: RawState): CatalogState {
  let products: Product[];
  try {
    products =
      Array.isArray(raw.products) && raw.products.length
        ? sanitizeProducts(raw.products)
        : cloneSeed();
  } catch {
    products = cloneSeed();
  }
  const storedSettings =
    raw.settings && typeof raw.settings === "object" && Object.keys(raw.settings).length
      ? raw.settings
      : DEFAULT_SETTINGS;
  return {
    products,
    categories: sanitizeCategories(raw.categories),
    promos: sanitizePromos(raw.promos),
    settings: sanitizeSettings(storedSettings),
  };
}

async function readRawState(): Promise<RawState> {
  if (useSupabase) {
    try {
      const { data, error } = await db()
        .from("catalog")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      return ((data?.data as RawState | undefined) ?? {}) as RawState;
    } catch (error) {
      console.error("[catalog] supabase read failed, using seed", error);
      return {};
    }
  }
  try {
    const raw = await readFile(FILE, "utf8");
    return JSON.parse(raw) as RawState;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("[catalog] file read failed", error);
    }
    return {};
  }
}

function payloadOf(state: CatalogState, rev: string) {
  return {
    products: state.products,
    categories: state.categories,
    promos: state.promos,
    settings: state.settings,
    rev,
  };
}

/** Strict read used by mutations: throws instead of silently seeding. */
async function readRawWithVersionStrict(): Promise<{ raw: RawState; version: RawVersion }> {
  if (useSupabase) {
    const { data, error } = await db()
      .from("catalog")
      .select("data, updated_at")
      .eq("id", "main")
      .maybeSingle();
    if (error) throw new CatalogConflictError("catalog_read_failed");
    if (!data) return { raw: {}, version: { rev: null, updatedAt: null } };
    const raw = (data.data ?? {}) as RawState & { rev?: unknown };
    return {
      raw,
      version: {
        rev: typeof raw.rev === "string" && raw.rev ? raw.rev : null,
        updatedAt: typeof data.updated_at === "string" ? data.updated_at : null,
      },
    };
  }
  try {
    const raw = JSON.parse(await readFile(FILE, "utf8")) as RawState & {
      updatedAt?: unknown;
      rev?: unknown;
    };
    return {
      raw,
      version: {
        rev: typeof raw.rev === "string" && raw.rev ? raw.rev : null,
        updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
      },
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { raw: {}, version: { rev: null, updatedAt: null } };
    }
    throw new CatalogConflictError("catalog_read_failed");
  }
}

async function writeRawState(state: CatalogState): Promise<CatalogState> {
  const rev = randomUUID();
  const payload = payloadOf(state, rev);
  if (useSupabase) {
    const { error } = await db()
      .from("catalog")
      .upsert({ id: "main", data: payload, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (error) throw error;
    return state;
  }

  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.${rev}.tmp`;
  await writeFile(
    tmp,
    JSON.stringify({ version: 1, ...payload, updatedAt: new Date().toISOString() }),
    "utf8"
  );
  await rename(tmp, FILE);
  return state;
}

/** Compare-and-swap write for Supabase; returns false on a lost race. */
async function writeRawWithVersion(
  state: CatalogState,
  version: RawVersion
): Promise<boolean> {
  const rev = randomUUID();
  const payload = payloadOf(state, rev);
  const now = new Date().toISOString();
  if (version.rev === null && version.updatedAt === null) {
    const { error } = await db()
      .from("catalog")
      .insert({ id: "main", data: payload, updated_at: now });
    if (!error) return true;
    // 23505 = unique_violation: another writer created the row first.
    if ((error as { code?: string }).code === "23505") return false;
    throw error;
  }
  let query = db()
    .from("catalog")
    .update({ data: payload, updated_at: now })
    .eq("id", "main");
  query =
    version.rev !== null
      ? query.eq("data->>rev", version.rev)
      : query.eq("updated_at", version.updatedAt ?? "");
  const { data, error } = await query.select("id");
  if (error) throw error;
  return Array.isArray(data) && data.length > 0;
}

async function getCatalogStateUncached(): Promise<CatalogState> {
  return stateFromRaw(await readRawState());
}

/**
 * Atomic read-modify-write for the catalog. The mutator receives a fresh,
 * uncached state and returns `{ next, result }` — `next: null` skips the
 * write. In production the write is a compare-and-swap on the row's revision
 * (stored in `data.rev`), so a concurrent stock reservation, promo use or
 * dashboard save makes the other writer re-run its mutator against the fresh
 * state instead of silently overwriting it. Locally an in-process queue
 * serialises mutations and the file is replaced atomically.
 *
 * The mutator may be called more than once on contention and should be pure
 * with respect to `state` (all side-effects belong in `result` handling).
 */
export async function mutateCatalogState<T>(
  mutate: (
    state: CatalogState
  ) => Promise<{ next: CatalogState | null; result: T }> | { next: CatalogState | null; result: T },
  options?: { retries?: number }
): Promise<T> {
  if (!useSupabase) {
    const run = localMutationChain.then(async () => {
      const { raw } = await readRawWithVersionStrict();
      const state = stateFromRaw(raw);
      const { next, result } = await mutate(state);
      if (next) {
        await writeRawState(next);
        revalidateTag("catalog");
      }
      return result;
    });
    localMutationChain = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  const retries = Math.max(1, options?.retries ?? 12);
  for (let attempt = 0; attempt < retries; attempt += 1) {
    const { raw, version } = await readRawWithVersionStrict();
    const state = stateFromRaw(raw);
    const { next, result } = await mutate(state);
    if (!next) return result;
    const ok = await writeRawWithVersion(next, version);
    if (ok) {
      revalidateTag("catalog");
      return result;
    }
    await new Promise((resolve) =>
      setTimeout(resolve, 10 + Math.floor(Math.random() * 40) + attempt * 10)
    );
  }
  throw new CatalogConflictError("catalog_busy");
}

let localMutationChain: Promise<void> = Promise.resolve();

/**
 * Cross-request Data Cache (one Supabase/file read per tag invalidation,
 * instead of one full read per pageview) + per-request React cache.
 * Every save revalidates the tag, so dashboard edits still apply instantly.
 * The key is versioned so a deployment that changes the catalog shape starts
 * from a fresh read instead of an older cached entry.
 */
const getCatalogStateCached = unstable_cache(getCatalogStateUncached, ["catalog-state-v7"], {
  tags: ["catalog"],
});

/** One catalog read per request: layout, metadata and the page itself share it. */
export const getCatalogState = cache(
  async (): Promise<CatalogState> => getCatalogStateCached()
);

export async function getCatalogProducts(): Promise<Product[]> {
  return (await getCatalogState()).products;
}

export function visibleProducts(products: Product[]): Product[] {
  return products.filter((p) => !p.hidden);
}

export async function saveCatalogState(input: {
  products?: unknown;
  categories?: unknown;
  promos?: unknown;
  settings?: unknown;
}): Promise<CatalogState> {
  // Validate outside the retry loop so bad payloads fail fast.
  const nextProducts =
    input.products !== undefined ? sanitizeProducts(input.products) : undefined;
  const nextCategories =
    input.categories !== undefined ? sanitizeCategories(input.categories) : undefined;
  const nextPromos = input.promos !== undefined ? sanitizePromos(input.promos) : undefined;
  const nextSettings =
    input.settings !== undefined ? sanitizeSettings(input.settings) : undefined;

  return mutateCatalogState((current) => {
    const next: CatalogState = {
      products: nextProducts ?? current.products,
      categories: nextCategories ?? current.categories,
      promos: nextPromos ?? current.promos,
      settings: nextSettings ?? current.settings,
    };
    return { next, result: next };
  });
}

/**
 * Legacy products-only save (accounting weighted-cost updates call this):
 * categories and promos are preserved untouched.
 */
export async function saveCatalogProducts(input: unknown): Promise<Product[]> {
  const saved = await saveCatalogState({ products: input });
  return saved.products;
}

/** Full reset to the seed defaults (products + categories + promos). */
export async function resetCatalogState(): Promise<CatalogState> {
  const seed: CatalogState = {
    products: cloneSeed(),
    categories: cloneSeedCategories(),
    promos: cloneSeedPromos(),
    settings: sanitizeSettings(null),
  };
  return mutateCatalogState(() => ({ next: seed, result: seed }));
}
