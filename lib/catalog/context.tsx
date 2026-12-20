"use client";

import { createContext, useContext, type ReactNode } from "react";
import {
  CATEGORIES,
  PRODUCTS,
  type CategoryDef,
  type Product,
  type PromoDef,
  type StoreSettings,
} from "@/lib/data";

/**
 * Visible catalog injected by the server layout (from Supabase or the local
 * file store, falling back to the seed in lib/data.ts). Defaults to the seed
 * so components rendered outside the provider still work.
 */
export const CatalogContext = createContext<Product[]>(PRODUCTS);

export type CatalogMeta = {
  categories: CategoryDef[];
  /**
   * Active promo rules — loaded lazily from /api/promos after hydration so
   * codes are not embedded in the static HTML / RSC payload.
   */
  promos?: PromoDef[];
  /** True once the client has finished its /api/promos fetch. */
  promosReady?: boolean;
  /** Approved-review aggregates per product id (count + average 1–5). */
  reviews?: Record<string, { count: number; avg: number }>;
  /** Dashboard store settings (fees, socials, text overrides) — resolved. */
  settings?: StoreSettings;
  /** Server-resolved payment availability (never trust client env alone). */
  payment?: { onlineWallet: boolean };
};

export const CatalogMetaContext = createContext<CatalogMeta>({
  categories: CATEGORIES,
  promos: [],
});

export function CatalogProvider({
  value,
  meta,
  children,
}: {
  value: Product[];
  meta?: CatalogMeta;
  children: ReactNode;
}) {
  return (
    <CatalogContext.Provider value={value}>
      <CatalogMetaContext.Provider
        value={
          meta ?? { categories: CATEGORIES, promos: [] }
        }
      >
        {children}
      </CatalogMetaContext.Provider>
    </CatalogContext.Provider>
  );
}

export function useCatalog(): Product[] {
  return useContext(CatalogContext);
}

export function useCatalogMeta(): CatalogMeta {
  return useContext(CatalogMetaContext);
}
