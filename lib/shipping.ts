import type { StoreSettings } from "./data";
import { DEFAULT_SETTINGS } from "./data";

/**
 * Shipping by delivery zone. The owner charges the courier's zone rate
 * (TelegraphX annex, Dec 2026) per governorate; every rate is editable from
 * the dashboard (settings.shippingZones) and falls back to the flat fee for
 * an unknown governorate. Free shipping above the configured threshold
 * applies before the zone lookup.
 */

export type ShippingZone =
  | "cairoGiza"
  | "alexandria"
  | "deltaCanal"
  | "upperEgypt"
  | "remote";

export const SHIPPING_ZONE_ORDER: ShippingZone[] = [
  "cairoGiza",
  "alexandria",
  "deltaCanal",
  "upperEgypt",
  "remote",
];

export const SHIPPING_ZONE_LABELS: Record<ShippingZone, { ar: string; en: string }> = {
  cairoGiza: { ar: "القاهرة والجيزة", en: "Cairo & Giza" },
  alexandria: { ar: "الإسكندرية", en: "Alexandria" },
  deltaCanal: { ar: "الدلتا والقناة", en: "Delta & Canal" },
  upperEgypt: { ar: "الصعيد", en: "Upper Egypt" },
  remote: { ar: "المناطق النائية", en: "Remote areas" },
};

/** Governorate (English name as stored on orders) → delivery zone. */
const GOVERNORATE_ZONE: Record<string, ShippingZone> = {
  Cairo: "cairoGiza",
  Giza: "cairoGiza",
  Alexandria: "alexandria",
  Qalyubia: "deltaCanal",
  Sharqia: "deltaCanal",
  Dakahlia: "deltaCanal",
  Gharbia: "deltaCanal",
  Menoufia: "deltaCanal",
  Beheira: "deltaCanal",
  "Kafr El Sheikh": "deltaCanal",
  Damietta: "deltaCanal",
  "Port Said": "deltaCanal",
  Ismailia: "deltaCanal",
  Suez: "deltaCanal",
  Faiyum: "upperEgypt",
  "Beni Suef": "upperEgypt",
  Minya: "upperEgypt",
  Asyut: "upperEgypt",
  Sohag: "upperEgypt",
  Qena: "upperEgypt",
  Luxor: "upperEgypt",
  Aswan: "remote",
  "Red Sea": "remote",
  Matrouh: "remote",
  "North Sinai": "remote",
  "South Sinai": "remote",
};

export function shippingZoneFor(governorate?: string | null): ShippingZone | null {
  if (!governorate) return null;
  return GOVERNORATE_ZONE[governorate.trim()] ?? null;
}

/** Resolved per-zone rates (dashboard overrides on top of the seed). */
export function zoneRates(
  settings?: Partial<StoreSettings> | null
): Record<ShippingZone, number> {
  const stored = settings?.shippingZones ?? {};
  const seed = settings?.shippingFlat ?? 0;
  const seedZones = DEFAULT_SETTINGS.shippingZones ?? {};
  const out = {} as Record<ShippingZone, number>;
  for (const zone of SHIPPING_ZONE_ORDER) {
    const v = stored[zone];
    out[zone] =
      typeof v === "number" && Number.isFinite(v) && v >= 0
        ? v
        : seedZones[zone] ?? seed;
  }
  return out;
}

/** Cheapest zone rate — used for "from X EGP" hints before a governorate is known. */
export function minZoneRate(settings?: Partial<StoreSettings> | null): number {
  return Math.min(...Object.values(zoneRates(settings)));
}

export function maxZoneRate(settings?: Partial<StoreSettings> | null): number {
  return Math.max(...Object.values(zoneRates(settings)));
}

/**
 * Delivery fee for a governorate + order subtotal. Free above the threshold;
 * otherwise the governorate's zone rate. When no/unknown governorate is known
 * yet it falls back to the cheapest zone rate ("from X") — never the legacy
 * flat fee, so a stale flat amount can't leak into checkout again.
 */
export function shippingForGovernorate(
  settings: Partial<StoreSettings> | null | undefined,
  governorate: string | null | undefined,
  subtotal: number
): number {
  const threshold = settings?.freeShippingThreshold ?? 0;
  if (threshold > 0 && subtotal >= threshold) return 0;
  const zone = shippingZoneFor(governorate);
  if (zone) return zoneRates(settings)[zone];
  return minZoneRate(settings);
}
