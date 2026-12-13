"use client";

import Link from "next/link";
import { useCatalog } from "@/lib/catalog/context";
import { useLang } from "@/lib/i18n";
import { ProductCard } from "../ProductCard";

export function EditSection() {
  const { t } = useLang();
  const products = useCatalog();

  return (
    <section id="edit" className="section">
      <div className="wrap">
        <div
          className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between"
          data-reveal
        >
          <div>
            <p className="eyebrow mb-5">{t("home.editKicker")}</p>
            <h2 className="display whitespace-pre-line text-h2">
              {t("home.editTitle")}
            </h2>
          </div>
          <div className="max-w-sm md:text-end">
            <p className="lead md:ms-auto">{t("home.editCopy")}</p>
            <Link href="/shop" className="link-line mt-6 inline-block text-bone/70">
              {t("home.allPieces")}
            </Link>
          </div>
        </div>

        <div className="mt-12 -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 no-scrollbar md:mx-0 md:mt-16 md:grid md:grid-cols-3 md:gap-x-6 md:gap-y-14 md:overflow-visible md:px-0 md:pb-0">
          {products.map((product, i) => (
            <div key={product.id} className="min-w-[76%] snap-start sm:min-w-[48%] md:min-w-0">
              <ProductCard product={product} index={i} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
