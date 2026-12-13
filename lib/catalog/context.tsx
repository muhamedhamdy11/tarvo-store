"use client";

import { createContext, useContext, type ReactNode } from "react";
import { PRODUCTS, type Product } from "@/lib/data";

/**
 * Visible catalog injected by the server layout (from Supabase or the local
 * file store, falling back to the seed in lib/data.ts). Defaults to the seed
 * so components rendered outside the provider still work.
 */
export const CatalogContext = createContext<Product[]>(PRODUCTS);

export function CatalogProvider({
  value,
  children,
}: {
  value: Product[];
  children: ReactNode;
}) {
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): Product[] {
  return useContext(CatalogContext);
}
