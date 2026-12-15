"use client";

import type { ReactNode } from "react";
import { LangProvider, type Lang } from "@/lib/i18n";
import { CatalogProvider, useCatalogMeta, type CatalogMeta } from "@/lib/catalog/context";
import { PRODUCTS, setSocialLinks, type Product } from "@/lib/data";
import { CartProvider } from "@/lib/cart";
import { WishlistProvider } from "@/lib/wishlist";
import { ToastProvider } from "@/lib/toast";

function SocialLinksSync() {
  const { settings } = useCatalogMeta();
  setSocialLinks(settings);
  return null;
}

export function Providers({
  initialLang,
  initialProducts,
  initialMeta,
  children,
}: {
  initialLang: Lang;
  initialProducts?: Product[];
  initialMeta?: CatalogMeta;
  children: ReactNode;
}) {
  return (
    <LangProvider initial={initialLang} overrides={initialMeta?.settings?.texts}>
      <CatalogProvider value={initialProducts ?? PRODUCTS} meta={initialMeta}>
        <SocialLinksSync />
        <ToastProvider>
          <CartProvider>
            <WishlistProvider>{children}</WishlistProvider>
          </CartProvider>
        </ToastProvider>
      </CatalogProvider>
    </LangProvider>
  );
}
