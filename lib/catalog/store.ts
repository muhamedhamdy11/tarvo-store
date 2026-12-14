import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { PRODUCTS, type Product } from "@/lib/data";

/**
 * Catalog store (products the storefront sells).
 *
 * Same dual-backend pattern as lib/orders/store.ts:
 * - Supabase (production): a single `catalog` row (id "main") holding
 *   { products: [...] } as JSON. See supabase/schema.sql.
 * - Local file fallback: `.data/catalog.json` for development.
 *
 * Falls back to the seed catalogue in lib/data.ts whenever storage is
 * unreachable or empty, so the storefront never breaks.
 */

const DATA_DIR = process.env.ORDERS_DIR || path.join(process.cwd(), ".data");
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

function cloneSeed(): Product[] {
  return JSON.parse(JSON.stringify(PRODUCTS)) as Product[];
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

const CATEGORIES = ["outerwear", "tops", "bottoms", "accessories"];
const GENDERS = ["men", "women", "unisex"];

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

    const colorsRaw = Array.isArray(r.colors) ? r.colors : [];
    const colors = colorsRaw
      .map((c) => {
        const o = (c && typeof c === "object" ? c : {}) as Record<string, unknown>;
        const hex = str(o.hex, 10);
        return {
          name: bi(o.name, ""),
          hex: /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#cccccc",
        };
      })
      .filter((c) => c.name.en || c.name.ar);

    const sizesRaw = Array.isArray(r.sizes) ? r.sizes : [];
    const sizes = [...new Set(sizesRaw.map((s) => str(s, 20)).filter(Boolean))];

    const detailsRaw = Array.isArray(r.details) ? r.details : [];
    const details = detailsRaw.map((d) => bi(d, "")).filter((d) => d.en || d.ar);

    const soldRaw = Array.isArray(r.soldOutSizes) ? r.soldOutSizes : [];
    const soldOutSizes = soldRaw.map((s) => str(s, 20)).filter((s) => sizes.includes(s));

    const badge = r.badge ? bi(r.badge, "") : undefined;
    const badgeClean = badge && (badge.en || badge.ar) ? badge : undefined;
    const modelFitRaw = r.modelFit ? bi(r.modelFit, "") : undefined;
    const modelFit =
      modelFitRaw && (modelFitRaw.en || modelFitRaw.ar) ? modelFitRaw : undefined;

    const imageRaw = str(r.image, 300);
    const image = /^(\/|https?:\/\/)/.test(imageRaw)
      ? imageRaw
      : seed?.image || "/media/p-tee.jpg";

    out.push({
      id,
      slug,
      name: bi(r.name, seed?.name.en || id),
      subtitle: bi(r.subtitle, seed?.subtitle.en || ""),
      price,
      costPrice: costPrice > 0 ? costPrice : undefined,
      ...(compareAt ? { compareAt } : {}),
      category: (CATEGORIES.includes(str(r.category))
        ? str(r.category)
        : seed?.category || "tops") as Product["category"],
      gender: (GENDERS.includes(str(r.gender))
        ? str(r.gender)
        : seed?.gender || "unisex") as Product["gender"],
      colors: colors.length
        ? colors
        : seed?.colors ?? [{ name: { en: "One", ar: "واحد" }, hex: "#cccccc" }],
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

export async function getCatalogProducts(): Promise<Product[]> {
  if (useSupabase) {
    try {
      const { data, error } = await db()
        .from("catalog")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      const arr = (data?.data as { products?: unknown } | undefined)?.products;
      if (Array.isArray(arr) && arr.length) return sanitizeProducts(arr);
    } catch (error) {
      console.error("[catalog] supabase read failed, using seed", error);
    }
    return cloneSeed();
  }

  try {
    const raw = await readFile(FILE, "utf8");
    const parsed = JSON.parse(raw) as { products?: unknown };
    if (Array.isArray(parsed.products) && parsed.products.length) {
      return sanitizeProducts(parsed.products);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("[catalog] file read failed", error);
    }
  }
  return cloneSeed();
}

export function visibleProducts(products: Product[]): Product[] {
  return products.filter((p) => !p.hidden);
}

export async function saveCatalogProducts(input: unknown): Promise<Product[]> {
  const clean = sanitizeProducts(input);

  if (useSupabase) {
    const { error } = await db()
      .from("catalog")
      .upsert(
        {
          id: "main",
          data: { products: clean },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );
    if (error) throw error;
    return clean;
  }

  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(
    tmp,
    JSON.stringify({ version: 1, products: clean, updatedAt: new Date().toISOString() }),
    "utf8"
  );
  await rename(tmp, FILE);
  return clean;
}
