"use client";

import type { ReactNode } from "react";
import { LangProvider, type Lang } from "@/lib/i18n";
import { CatalogProvider } from "@/lib/catalog/context";
import { PRODUCTS, type Product } from "@/lib/data";
import { CartProvider } from "@/lib/cart";
import { ToastProvider } from "@/lib/toast";

export function Providers({
  initialLang,
  initialProducts,
  children,
}: {
  initialLang: Lang;
  initialProducts?: Product[];
  children: ReactNode;
}) {
  return (
    <LangProvider initial={initialLang}>
      <CatalogProvider value={initialProducts ?? PRODUCTS}>
        <ToastProvider>
          <CartProvider>{children}</CartProvider>
        </ToastProvider>
      </CatalogProvider>
    </LangProvider>
  );
}
