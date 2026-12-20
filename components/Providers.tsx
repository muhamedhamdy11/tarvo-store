"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LangProvider, type Lang } from "@/lib/i18n";
import { CatalogProvider, type CatalogMeta } from "@/lib/catalog/context";
import { CATEGORIES, PRODUCTS, type Product, type PromoDef } from "@/lib/data";
import { CartProvider } from "@/lib/cart";
import { WishlistProvider } from "@/lib/wishlist";
import { ToastProvider } from "@/lib/toast";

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
  // Promo codes are delivered lazily (not in the static HTML/RSC payload) so
  // they never leak into page source. Paused codes return an empty list.
  const [promos, setPromos] = useState<PromoDef[]>([]);
  const [promosReady, setPromosReady] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/promos", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; promos?: PromoDef[] } | null) => {
        if (!alive) return;
        if (data?.ok && Array.isArray(data.promos)) setPromos(data.promos);
        setPromosReady(true);
      })
      .catch(() => {
        if (alive) setPromosReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const meta = useMemo<CatalogMeta>(
    () => ({
      categories: initialMeta?.categories ?? CATEGORIES,
      reviews: initialMeta?.reviews,
      settings: initialMeta?.settings,
      payment: initialMeta?.payment,
      promos,
      promosReady,
    }),
    [initialMeta, promos, promosReady]
  );

  return (
    <LangProvider initial={initialLang} overrides={initialMeta?.settings?.texts}>
      <CatalogProvider value={initialProducts ?? PRODUCTS} meta={meta}>
        <ToastProvider>
          <CartProvider>
            <WishlistProvider>{children}</WishlistProvider>
          </CartProvider>
        </ToastProvider>
      </CatalogProvider>
    </LangProvider>
  );
}
