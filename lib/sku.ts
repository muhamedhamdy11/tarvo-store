import type { Product } from "./data";

/**
 * SKU scheme: one stored base SKU per product (e.g. TAR-C001-HOD) and a
 * deterministic suffix for each variant (colour + size), e.g.
 * TAR-C001-HOD-BLK-M. The base is edited in the dashboard; the suffix is
 * derived from the product's own colour/size data so it can never drift.
 */

const COLOR_CODES: Record<string, string> = {
  Black: "BLK",
  "Grey Melange": "GRY",
  Cream: "CRM",
  Taupe: "TPE",
  White: "WHT",
  Navy: "NVY",
  Blue: "BLU",
  Green: "GRN",
  Olive: "OLV",
  Red: "RED",
  Beige: "BGE",
  Brown: "BRN",
};

/** 3-letter colour code: known palette map, else the first letters of the name. */
export function colorCode(nameEn: string): string {
  const known = COLOR_CODES[nameEn.trim()];
  if (known) return known;
  const letters = nameEn
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  return letters.slice(0, 3) || "CLR";
}

/** Stored base SKU, or a safe fallback derived from the product id. */
export function baseSku(product: Pick<Product, "sku" | "id">): string {
  const stored = (product.sku ?? "").trim().toUpperCase();
  if (stored) return stored;
  return `TAR-${product.id.toUpperCase()}`;
}

/** Full variant SKU: base + colour (+ size). */
export function variantSku(
  product: Pick<Product, "sku" | "id">,
  colorEn: string,
  size?: string
): string {
  const base = baseSku(product);
  const color = colorCode(colorEn);
  return size ? `${base}-${color}-${size.toUpperCase()}` : `${base}-${color}`;
}
