"use client";

import { useEffect, useState } from "react";
import { useCatalog } from "@/lib/catalog/context";
import { useLang } from "@/lib/i18n";
import { loadRecentlyViewed } from "@/lib/recently-viewed";
import { ProductCard } from "./ProductCard";

export function RecentlyViewed() {
  const { t } = useLang();
  const products = useCatalog();
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    setIds(loadRecentlyViewed());
  }, []);

  const items = ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  if (items.length === 0) return null;

  return (
    <section className="pb-24 pt-4">
      <div className="wrap">
        <div className="border-t border-bone/10 pt-12">
          <h2 className="display text-h3">{t("recent.title")}</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {items.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
