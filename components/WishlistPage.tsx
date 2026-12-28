"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useWishlist } from "@/lib/wishlist";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { useLang } from "@/lib/i18n";
import { BRAND } from "@/lib/data";
import { formatEGP, localizedNumber, piecesWord } from "@/lib/format";
import { ProductCard } from "./ProductCard";

export function WishlistPage() {
  const { t, bi, lang } = useLang();
  const { ids, clear } = useWishlist();
  const products = useCatalog();
  const { settings } = useCatalogMeta();
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const items = ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const waDigits = settings?.whatsapp || BRAND.whatsapp;
  const waLines = items.map(
    (p) => `• ${bi(p.name)} — ${formatEGP(p.price, lang)}\n${origin}/product/${p.slug}`
  );
  const waHref = origin
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `${lang === "ar" ? "دي القطع اللي في مفضلتي على TARVO:" : "These are the pieces in my TARVO wishlist:"}\n${waLines.join("\n")}`
      )}`
    : undefined;

  return (
    <section className="pb-24 pt-[120px] md:pt-[136px]">
      <div className="wrap">
        <p className="eyebrow">
          <span className="dot-live" />
          {t("wishlist.kicker")}
        </p>
        <h1 className="display mt-5 text-[clamp(2.2rem,6vw,4rem)]">
          {t("wishlist.title")}
        </h1>

        {items.length === 0 ? (
          <div className="mt-12 flex min-h-[260px] flex-col items-center justify-center border border-dashed border-bone/12 px-8 text-center">
            <span aria-hidden className="font-brand text-[28px] text-bone/30">TARVO</span>
            <p className="mt-4 max-w-[36ch] text-[12px] leading-relaxed text-bone/65">
              {t("wishlist.empty")}
            </p>
            <Link href="/shop" className="btn btn-outline mt-6">
              <span>{t("wishlist.shop")}</span>
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-[11px] text-bone/65">
                {localizedNumber(items.length, lang)} {piecesWord(items.length, lang, true)}
              </p>
              <span className="flex items-center gap-5">
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block py-2 text-[10px] tracking-[0.14em] text-sand uppercase underline underline-offset-4 transition hover:text-bone"
                  >
                    {lang === "ar" ? "ابعت المفضلة واتساب" : "Send wishlist on WhatsApp"}
                  </a>
                )}
                <button
                  type="button"
                  onClick={clear}
                  className="inline-block py-2 text-[10px] tracking-[0.14em] text-bone/65 uppercase underline underline-offset-4 transition hover:text-bone"
                >
                  {t("wishlist.clear")}
                </button>
              </span>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
              {items.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
