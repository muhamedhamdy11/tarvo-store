"use client";

import { COMPLETE_LOOKS, availableSize, stockOf, type Product } from "@/lib/data";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { formatEGP } from "@/lib/format";
import { track } from "@/lib/analytics";
import { ProductVisual } from "../ProductVisual";

export function CompleteLook({
  product,
  selectedSize = "",
}: {
  product: Product;
  selectedSize?: string;
}) {
  const { t, bi, lang } = useLang();
  const { add } = useCart();
  const { push } = useToast();

  const catalog = useCatalog();
  const { settings } = useCatalogMeta();
  const paused = settings?.orderingPaused === true;
  const lookIds =
    COMPLETE_LOOKS[product.id] ??
    catalog
      .filter((p) => p.id !== product.id && p.category !== product.category)
      .slice(0, 3)
      .map((p) => p.id);
  const pieces = lookIds
    .map((id) => catalog.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));
  if (pieces.length === 0) return null;

  const lookTotal = product.price + pieces.reduce((n, p) => n + p.price, 0);

  // Prefer the size the customer just picked on this product when the
  // piece shares that size system and it's buyable; otherwise default.
  const pickSize = (piece: Product): string => {
    const fallback = availableSize(piece);
    if (!selectedSize) return fallback;
    if (
      piece.sizes.includes(selectedSize) &&
      !piece.soldOutSizes?.includes(selectedSize) &&
      stockOf(piece.colors[0], selectedSize) !== 0
    ) {
      return selectedSize;
    }
    return fallback;
  };

  const addPiece = (piece: Product) => {
    if (paused) return;
    add(piece.id, pickSize(piece), piece.colors[0].name.en, 1);
    push(t("toast.added"));
  };

  const addAll = () => {
    if (paused) return;
    for (const piece of pieces) {
      add(piece.id, pickSize(piece), piece.colors[0].name.en, 1);
    }
    track("add_to_cart", {
      items: pieces.map((p) => ({
        id: p.id,
        name: p.name.en,
        price: p.price,
        qty: 1,
      })),
    });
    push(t("toast.added"));
  };

  return (
    <div className="mt-16 border-t border-bone/10 pt-10 md:mt-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className="display text-h3">{t("product.complete")}</h2>
        <p className="num text-[12px] tabular-nums text-bone/65">
          <span className="me-3 text-[9px] tracking-[0.14em] text-bone/60 uppercase">
            {t("look.totalLabel")}{" "}
          </span>
          {formatEGP(lookTotal, lang)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6">
        {pieces.map((piece) => {
          const size = pickSize(piece);
          return (
            <div key={piece.id}>
              <div className="relative aspect-[4/5] overflow-hidden rounded-[3px] bg-[#ece5d9]">
                <ProductVisual
                  product={piece}
                  color={piece.colors[0].hex}
                  showMeta={false}
                  className="h-full w-full"
                />
              </div>
              <p className="display mt-3 text-[14px] leading-tight">
                {bi(piece.name)}
              </p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="num text-[12px] tabular-nums text-bone/55">
                  {formatEGP(piece.price, lang)}
                </span>
                {paused ? (
                  <span className="text-[9.5px] tracking-[0.06em] text-sand">
                    {lang === "ar" ? "استقبال الأوردرات الجديدة متوقف مؤقتًا" : "New orders are paused for now"}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => addPiece(piece)}
                    className="rounded-full border border-bone/20 px-3.5 py-1.5 text-[9.5px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
                  >
                    {t("common.add")} · {size}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-[11px] leading-relaxed text-bone/60">
          {t("look.note")}
        </p>
        {paused ? (
          <p className="shrink-0 rounded-full border border-sand/40 bg-sand/[0.08] px-4 py-2.5 text-[11px] text-sand">
            {lang === "ar"
              ? "استقبال الأوردرات الجديدة متوقف مؤقتًا — بنرجع قريب."
              : "New orders are paused for now — we'll be back soon."}
          </p>
        ) : (
          <button type="button" onClick={addAll} className="btn btn-outline shrink-0">
            <span>{t("look.addAll")}</span>
            <span className="num text-[11px] tabular-nums opacity-60">
              {formatEGP(pieces.reduce((n, p) => n + p.price, 0), lang)}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
