"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { stockOf, type Product } from "@/lib/data";
import { useCart } from "@/lib/cart";
import { useWishlist } from "@/lib/wishlist";
import { useCatalogMeta } from "@/lib/catalog/context";
import { useLang } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { formatEGP, localizedNumber } from "@/lib/format";
import { track } from "@/lib/analytics";
import { ProductVisual } from "./ProductVisual";

export function ProductCard({
  product,
  index = 0,
  large = false,
}: {
  product: Product;
  index?: number;
  large?: boolean;
}) {
  const { bi, t, lang } = useLang();
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const wished = has(product.id);
  const { reviews: reviewAgg, settings } = useCatalogMeta();
  const paused = settings?.orderingPaused === true;
  const agg = reviewAgg?.[product.id];
  const unavailableCount = product.sizes.filter(
    (s) =>
      product.soldOutSizes?.includes(s) ||
      product.colors.every((c) => stockOf(c, s) === 0)
  ).length;
  const sizeSoldOut = (size: string) =>
    product.soldOutSizes?.includes(size) ||
    product.colors.every((c) => stockOf(c, size) === 0);
  const sizeSoldOutInColor = (size: string, color: Product["colors"][number]) =>
    product.soldOutSizes?.includes(size) || stockOf(color, size) === 0;
  const { push } = useToast();
  const lowStock = (() => {
    let min: number | null = null;
    for (const c of product.colors)
      for (const s of product.sizes) {
        if (product.soldOutSizes?.includes(s)) continue;
        const st = stockOf(c, s);
        if (st !== undefined && st > 0) min = min === null ? st : Math.min(min, st);
      }
    return min !== null && min <= 3 ? min : null;
  })();
  const [pickSize, setPickSize] = useState(false);
  const [selColor, setSelColor] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);

  const onMove = (e: React.MouseEvent) => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const el = frameRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${px * 5}deg) rotateX(${
      -py * 5
    }deg)`;
  };

  const onLeave = () => {
    const el = frameRef.current;
    if (el) el.style.transform = "";
  };

  const handleAdd = (size: string) => {
    if (paused) return;
    const color = product.colors[selColor] ?? product.colors[0];
    if (sizeSoldOutInColor(size, color)) return;
    add(product.id, size, color.name.en);
    track("add_to_cart", {
      items: [{ id: product.id, name: product.name.en, price: product.price, qty: 1 }],
    });
    push(`${t("toast.added")} — ${bi(product.name)}`);
    setPickSize(false);
  };

  return (
    <article className="product-card group relative" data-reveal style={{ "--d": `${index * 70}ms` } as React.CSSProperties}>
      <div
        ref={frameRef}
        className="tilt relative overflow-hidden rounded-[3px]"
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        <div className={large ? "relative aspect-[4/5] md:aspect-[16/11]" : "relative aspect-[4/5]"}>
          <div className="card-tone h-full w-full">
            <ProductVisual product={product} index={index} alt={bi(product.imageAlt)} className="h-full w-full" />
          </div>
          <Link
            href={`/product/${product.slug}`}
            className="absolute inset-0 z-10 block"
            data-cursor={t("common.view")}
            aria-label={bi(product.name)}
          />
        </div>

        <button
          type="button"
          data-testid="wishlist-toggle"
          onClick={(e) => {
            e.preventDefault();
            toggle(product.id);
          }}
          aria-pressed={wished}
          aria-label={t("wishlist.toggle")}
          className={`absolute start-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full border backdrop-blur-md transition md:start-4 md:top-4 ${
            wished
              ? "border-[#9a6b45]/50 bg-[#9a6b45]/90 text-[#f6f2ea]"
              : "border-ink/10 bg-[#f6f2ea]/75 text-ink hover:bg-[#f6f2ea]"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill={wished ? "currentColor" : "none"} aria-hidden>
            <path d="M12 20.7C6.4 17 3 13.6 3 9.9 3 7.2 5.1 5 7.7 5c1.7 0 3.3.9 4.3 2.5C13 5.9 14.6 5 16.3 5 18.9 5 21 7.2 21 9.9c0 3.7-3.4 7.1-9 10.8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </button>

        {product.badge && (
          <div className="pointer-events-none absolute top-4 end-4 z-10 md:top-5 md:end-5">
            <span className="badge border-ink/15 bg-[#f6f2ea]/65 text-ink backdrop-blur-md">
              {bi(product.badge)}
            </span>
          </div>
        )}

        <div className="quick-bar absolute inset-x-0 bottom-0 z-20 bg-[#f6f2ea]/92 px-3 py-3 backdrop-blur-md max-md:translate-y-0">
          {paused ? (
            <div className="flex min-h-11 items-center justify-between gap-2">
              <span className="text-[9.5px] leading-relaxed tracking-[0.04em] text-ink/70">
                {lang === "ar"
                  ? "استقبال الأوردرات الجديدة متوقف مؤقتًا — بنرجع قريب"
                  : "New orders are paused for now — back soon"}
              </span>
              <Link
                href={`/product/${product.slug}`}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-ink/20 px-3.5 text-[9.5px] font-medium tracking-[0.12em] text-ink uppercase transition hover:bg-ink hover:text-bone"
              >
                {lang === "ar" ? "التفاصيل" : "Details"}
              </Link>
            </div>
          ) : pickSize ? (
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-2">
                {product.colors.map((c, ci) => (
                  <button
                    key={c.name.en}
                    type="button"
                    onClick={() => setSelColor(ci)}
                    aria-pressed={ci === selColor}
                    aria-label={bi(c.name)}
                    title={bi(c.name)}
                    className={`h-6 w-6 rounded-full ring-1 ring-ink/25 ring-offset-2 ring-offset-[#f6f2ea] transition ${ci === selColor ? "ring-ink" : "opacity-70 hover:opacity-100"}`}
                    style={{ background: c.hex }}
                  />
                ))}
                <span className="ms-1 text-[10px] text-ink/70">
                  {bi(product.colors[selColor]?.name ?? product.colors[0].name)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {product.sizes.map((size) => {
                  const out = sizeSoldOutInColor(size, product.colors[selColor] ?? product.colors[0]);
                  return (
                    <button
                      key={size}
                      disabled={out}
                      onClick={() => handleAdd(size)}
                      className={`min-h-11 min-w-11 rounded-full border border-ink/20 px-2.5 text-[10px] tracking-[0.08em] text-ink transition hover:bg-ink hover:text-bone ${out ? "cursor-not-allowed opacity-35 line-through hover:bg-transparent hover:text-ink" : ""}`}
                    >
                      {size}
                    </button>
                  );
                })}
                <button
                  onClick={() => setPickSize(false)}
                  className="ms-1 grid min-h-11 min-w-11 place-items-center px-2 text-[12px] text-ink/65 hover:text-ink"
                  aria-label={t("common.close")}
                >
                  ✕
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[9px] tracking-[0.18em] text-ink/65 uppercase">
                {product.sizes.length > 1
                  ? `${localizedNumber(product.sizes.length, lang)} ${lang === "ar" ? "مقاسات" : "sizes"}`
                  : bi(product.subtitle)}
              </span>
              <button
                onClick={() =>
                  product.sizes.length === 1
                    ? handleAdd(product.sizes[0])
                    : setPickSize(true)
                }
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 py-2 text-[9.5px] font-medium tracking-[0.14em] text-bone uppercase transition hover:bg-[#9a6b45]"
              >
                {t("common.quickAdd")}
                <span aria-hidden>+</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h3 className="display text-[18px] leading-[1.45] tracking-[-0.01em] md:text-[21px] md:leading-[1.4]">
            <Link href={`/product/${product.slug}`} className="transition-opacity hover:opacity-60">
              {bi(product.name)}
            </Link>
          </h3>
          <p className="mt-1 text-[11px] tracking-[0.04em] text-bone/65">
            {bi(product.subtitle)}
          </p>
          {unavailableCount > 0 && (
            <p className="mt-1 text-[10px] text-[#d99c86]">
              {unavailableCount >= product.sizes.length
                ? lang === "ar"
                  ? "نفدت الكمية"
                  : "Sold out"
                : lang === "ar"
                  ? "بعض المقاسات نفدت"
                  : "Some sizes sold out"}
            </p>
          )}
          {lowStock && (
            <p className="mt-1 text-[10px] font-medium text-sand">
              {lang === "ar"
                ? `باقي ${localizedNumber(lowStock, lang)} بس — اطلب بسرعة`
                : `Only ${lowStock} left — order soon`}
            </p>
          )}
          {agg && agg.count > 0 && (
            <p
              className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-bone/60"
              role="img"
              aria-label={`${localizedNumber(Number(agg.avg.toFixed(1)), lang)} / 5 · ${localizedNumber(agg.count, lang)} ${lang === "ar" ? "تقييم" : "reviews"}`}
            >
              <span aria-hidden="true" className="tracking-[0.08em] text-sand">
                {"★".repeat(Math.round(agg.avg)) + "☆".repeat(5 - Math.round(agg.avg))}
              </span>
              <span className="num tabular-nums">
                {localizedNumber(Number(agg.avg.toFixed(1)), lang)} ({localizedNumber(agg.count, lang)})
              </span>
            </p>
          )}
        </div>
        <div className="shrink-0 text-start sm:text-end">
          <div className="num text-[13.5px] leading-none tabular-nums md:text-[14px]">
            {formatEGP(product.price, lang)}
          </div>
          {product.compareAt && (
            <div className="num mt-1 text-[11px] leading-none tabular-nums text-bone/55 line-through">
              {formatEGP(product.compareAt, lang)}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        {product.colors.map((c) => (
          <span
            key={c.name.en}
            title={bi(c.name)}
            className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-bone/25 ring-offset-2 ring-offset-ink"
            style={{ background: c.hex }}
          />
        ))}
        <span className="min-w-0 flex-1 text-[9px] leading-snug tracking-[0.04em] text-bone/65">
          {product.colors.map((c) => bi(c.name)).join(" · ")}
        </span>
        <span className="shrink-0 text-[9px] tracking-[0.18em] text-bone/55 uppercase">
          {product.gender === "women" ? bi({ en: "Women", ar: "نسائي" }) : product.gender === "men" ? bi({ en: "Men", ar: "رجالي" }) : bi({ en: "Unisex", ar: "للجنسين" })}
        </span>
      </div>
    </article>
  );
}
