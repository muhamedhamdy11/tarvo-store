"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BRAND, type Product, colorPhotos, resolveSocialLinks, stockOf } from "@/lib/data";
import { maxZoneRate, minZoneRate } from "@/lib/shipping";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { track } from "@/lib/analytics";
import { formatEGP, cx, localizedNumber } from "@/lib/format";
import { variantSku } from "@/lib/sku";
import { ProductVisual } from "../ProductVisual";
import { ProductCard } from "../ProductCard";
import { CompleteLook } from "./CompleteLook";
import { Reviews } from "./Reviews";
import { RestockNotify } from "./RestockNotify";
import { useWishlist } from "@/lib/wishlist";
import { pushRecentlyViewed } from "@/lib/recently-viewed";
import { SizeGuide } from "./SizeGuide";
import { SizeChartTable } from "./SizeChartTable";

function Row({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-bone/12">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-6 py-5 text-start transition-opacity hover:opacity-65"
        aria-expanded={open}
      >
        <span className="text-[11px] tracking-[0.16em] uppercase">{title}</span>
        <span
          className={`text-[16px] leading-none transition-transform duration-500 ${open ? "rotate-45" : ""}`}
          aria-hidden
        >
          +
        </span>
      </button>
      <div className="acc-panel" data-open={open}>
        <div>
          <div className="pb-6 pe-8 text-[13px] leading-relaxed text-bone/55">{children}</div>
        </div>
      </div>
    </div>
  );
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7z" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="6" cy="17.5" r="1.8" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="17" cy="17.5" r="1.8" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function ReturnIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path d="M4 9h12a4 4 0 0 1 0 8H9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="m7.5 5.5-3.5 3.5 3.5 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ProductDetail({ product }: { product: Product }) {
  const { t, bi, lang } = useLang();
  const { add, setOpen } = useCart();
  const router = useRouter();
  const { push } = useToast();
  const [colorIdx, setColorIdx] = useState(0);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [lightbox, setLightbox] = useState(false);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const [guide, setGuide] = useState(false);
  const [guideView, setGuideView] = useState<"finder" | "chart">("finder");
  const [err, setErr] = useState(false);
  const [stockErr, setStockErr] = useState(false);
  const [pageUrl, setPageUrl] = useState("");

  const color = product.colors[colorIdx];
  const oneSize = product.sizes.length === 1;
  const effectiveSize = oneSize ? product.sizes[0] : size;
  const trackedStock = effectiveSize ? stockOf(color, effectiveSize) : undefined;
  const qtyCap =
    trackedStock !== undefined && trackedStock > 0 ? Math.min(9, trackedStock) : 9;
  const zeroStockSizes = product.sizes.filter((s) => stockOf(color, s) === 0);
  const catalog = useCatalog();
  const { reviews: reviewAgg, settings } = useCatalogMeta();
  const paused = settings?.orderingPaused === true;
  const whatsappUrl = resolveSocialLinks(settings).whatsappUrl;
  const shippingFrom = minZoneRate(settings);
  const agg = reviewAgg?.[product.id];
  const related = catalog.filter((p) => p.id !== product.id).slice(0, 3);
  const shareText = `${bi(product.name)} — ${formatEGP(product.price, lang)}`;
  const waShareUrl = pageUrl
    ? `${whatsappUrl}?text=${encodeURIComponent(`${shareText}\n${pageUrl}?utm_source=whatsapp&utm_medium=share`)}`
    : undefined;
  const fbShareUrl = pageUrl
    ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${pageUrl}?utm_source=facebook&utm_medium=share`)}`
    : undefined;
  const waAskText =
    lang === "ar"
      ? `مرحبًا TARVO، عندي استفسار عن ${bi(product.name)}${effectiveSize ? ` — المقاس ${effectiveSize}` : ""}، اللون ${bi(color.name)}. متاح؟`
      : `Hi TARVO, I have a question about ${bi(product.name)}${effectiveSize ? ` — size ${effectiveSize}` : ""}, colour ${bi(color.name)}. Is it available?`;
  const waAskUrl = `${whatsappUrl}?text=${encodeURIComponent(waAskText)}`;
  const waOrderText =
    lang === "ar"
      ? `مرحبًا TARVO، عايز أطلب:\n${bi(product.name)} — ${formatEGP(product.price, lang)}${qty > 1 ? ` ×${qty}` : ""}\nاللون: ${bi(color.name)}\nالمقاس: ${effectiveSize && effectiveSize.trim() ? effectiveSize : "لسه هحدده معاك"}\n${pageUrl}`
      : `Hi TARVO, I'd like to order:\n${bi(product.name)} — ${formatEGP(product.price, lang)}${qty > 1 ? ` ×${qty}` : ""}\nColour: ${bi(color.name)}\nSize: ${effectiveSize && effectiveSize.trim() ? effectiveSize : "to confirm with you"}\n${pageUrl}`;
  const waOrderUrl = `${whatsappUrl}?text=${encodeURIComponent(waOrderText)}`;
  const copyProductLink = async () => {
    const url = pageUrl || `${window.location.origin}/product/${product.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      push(t("toast.copied"));
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        push(t("toast.copied"));
      } catch {
        /* clipboard unavailable */
      }
      ta.remove();
    }
  };
  const guideKind: "tops" | "bottoms" =
    product.category === "bottoms" ? "bottoms" : "tops";
  const [showBar, setShowBar] = useState(false);
  const [addedOpen, setAddedOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowBar(window.scrollY > 720);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { has: wishlistHas, toggle: wishlistToggle } = useWishlist();
  const wished = wishlistHas(product.id);

  useEffect(() => {
    pushRecentlyViewed(product.id);
  }, [product.id]);

  useEffect(() => {
    setPageUrl(`${window.location.origin}/product/${product.slug}`);
  }, [product.slug]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "Tab" && lightboxRef.current) {
        const focusable = Array.from(
          lightboxRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightbox]);

  useEffect(() => {
    track("view_item", {
      items: [
        {
          id: product.id,
          name: product.name.en,
          price: product.price,
          qty: 1,
        },
      ],
    });
  }, [product.id, product.name.en, product.price]);

  const doAdd = () => {
    if (paused) return;
    if (!oneSize && !size) {
      setErr(true);
      document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (trackedStock !== undefined && qty > trackedStock) {
      setStockErr(true);
      return;
    }
    add(product.id, oneSize ? product.sizes[0] : size, color.name.en, qty);
    track("add_to_cart", {
      items: [{ id: product.id, name: product.name.en, price: product.price, qty }],
    });
    setOpen(false);
    setAddedOpen(true);
  };

  const doBuyNow = () => {
    if (paused) return;
    if (!oneSize && !size) {
      setErr(true);
      document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (trackedStock !== undefined && qty > trackedStock) {
      setStockErr(true);
      return;
    }
    add(product.id, oneSize ? product.sizes[0] : size, color.name.en, qty);
    track("add_to_cart", {
      items: [{ id: product.id, name: product.name.en, price: product.price, qty }],
    });
    setOpen(false);
    router.push("/checkout");
  };

  const variantPhotos = [...new Set(colorPhotos(product, colorIdx))];
  const variantSrc =
    variantPhotos[Math.min(photoIdx, variantPhotos.length - 1)] ??
    product.image;
  // Variant SKU: stored base (TAR-C001-HOD) + colour + size.
  const sku = variantSku(product, color.name.en, effectiveSize);
  // Dated estimate must not render during SSR/hydration: SSG pages are
  // prerendered at build time, so a build-date label mismatches the
  // visit-date label on hydration (#418). Start generic, fill in on mount.
  // The product page cannot know the governorate yet, so it must not print a
  // dated range that checkout will contradict: 1–3 working days in Cairo &
  // Giza, 3–5 elsewhere, which is 1–5 as a range.
  const estimate =
    lang === "ar"
      ? "من 1 لـ 5 أيام عمل حسب محافظتك"
      : "1–5 working days, depending on your governorate";

  return (
    <>
      <section className="pb-28 pt-[120px] md:pt-[136px] lg:pb-24">
        <div className="wrap">
          <nav className="flex items-center gap-1.5 text-[9.5px] tracking-[0.14em] text-bone/60 uppercase" aria-label={lang === "ar" ? "مسار التنقل" : "Breadcrumb"}>
            <Link href="/" className="inline-block py-1.5 transition hover:text-bone">{lang === "ar" ? "الرئيسية" : "Home"}</Link>
            <span className="text-bone/20" aria-hidden>/</span>
            <Link href="/shop" className="inline-block py-1.5 transition hover:text-bone">{t("product.breadcrumb")}</Link>
            <span className="text-bone/20" aria-hidden>/</span>
            <span className="truncate py-1.5 text-bone/60" aria-current="page">{bi(product.name)}</span>
          </nav>

          <div className="mt-3 grid grid-cols-1 gap-5 md:mt-6 md:grid-cols-2 md:gap-8 lg:gap-14 xl:gap-20">
            {/* Gallery */}
            <div className="min-w-0 md:sticky md:top-[124px] md:self-start lg:top-[132px]">
              <button
                type="button"
                onClick={() => setLightbox(true)}
                aria-label={lang === "ar" ? "اضغط للتكبير" : "Click to zoom"}
                className="group relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden rounded-[3px] sm:aspect-square md:aspect-[4/5]"
              >
                <ProductVisual
                  key={variantSrc}
                  product={product}
                  color={color.hex}
                  src={variantSrc}
                  alt={`${bi(product.imageAlt)} — ${bi(color.name)}`}
                  photoScale={1}
                  className="color-swap h-full w-full transition-transform duration-[1.2s] group-hover:scale-[1.015]"
                  label={bi(color.name)}
                  sizes="(max-width: 768px) 100vw, 50vw"
                  priority
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-24 bg-gradient-to-t from-[#08080a]/35 to-transparent" />
                <span className="absolute bottom-4 end-4 z-[3] rounded-full border border-bone/20 bg-ink/40 px-3 py-1 text-[9.5px] tracking-[0.18em] text-bone/70 uppercase backdrop-blur">
                  {lang === "ar" ? "اضغط للتكبير" : "Click to zoom"}
                </span>
              </button>

              <div className="mt-2 grid grid-cols-5 gap-1.5 sm:mt-3 sm:gap-2 md:grid-cols-3 md:gap-3">
                {variantPhotos.map((src, pi) => (
                  <button
                    key={`${src}-${pi}`}
                    onClick={() => setPhotoIdx(pi)}
                    aria-pressed={photoIdx === pi}
                    className={cx(
                      "relative aspect-square overflow-hidden rounded-[2px] ring-1 transition",
                      photoIdx === pi ? "ring-sand" : "ring-bone/15 hover:ring-bone/40"
                    )}
                    aria-label={`${bi(color.name)} — ${pi + 1}`}
                  >
                    <ProductVisual product={product} color={color.hex} src={src} showMeta={false} className="h-full w-full" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setLightbox(true)}
                  className="relative aspect-square overflow-hidden rounded-[2px] ring-1 ring-bone/15 transition hover:ring-bone/40"
                  aria-label={lang === "ar" ? "اضغط للتكبير" : "Click to zoom"}
                >
                  <ProductVisual product={product} color={color.hex} src={variantSrc} showMeta={false} photoScale={1.7} className="h-full w-full" />
                </button>
              </div>

              <div className="mt-4 hidden items-center justify-between text-[9.5px] tracking-[0.18em] text-bone/55 uppercase md:flex">
                {!paused && <span>{t("product.lowStock")}</span>}
                <span>{product.drop} — {new Date().getFullYear()}</span>
              </div>
            </div>

            {lightbox && (
              <div
                ref={lightboxRef}
                role="dialog"
                aria-modal="true"
                aria-label={lang === "ar" ? "عارض الصور" : "Image viewer"}
                className="fixed inset-0 z-[260] flex items-center justify-center bg-ink/95 backdrop-blur-sm"
                onClick={() => setLightbox(false)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <figure className="flex max-h-[92vh] flex-col items-center gap-3 px-4">
                  <img
                    src={variantSrc}
                    alt={`${bi(product.imageAlt)} — ${bi(color.name)}`}
                    className="max-h-[82vh] w-auto max-w-[94vw] cursor-zoom-out rounded-[2px] object-contain ring-1 ring-bone/20"
                  />
                  <figcaption className="text-center text-[10px] leading-relaxed tracking-[0.1em] text-bone/60">
                    {bi(product.name)} · {bi(color.name)}
                    {variantPhotos.length > 1 ? ` · ${photoIdx + 1}/${variantPhotos.length}` : ""}
                    {" · "}
                    {lang === "ar" ? "اضغط في أي مكان للإغلاق" : "Click anywhere to close"}
                  </figcaption>
                </figure>
                <button
                  type="button"
                  aria-label={lang === "ar" ? "إغلاق" : "Close"}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox(false);
                  }}
                  className="absolute end-4 top-4 grid h-11 w-11 place-items-center rounded-full border border-bone/25 text-bone transition hover:border-sand hover:text-sand md:end-7 md:top-6"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
                {variantPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label={lang === "ar" ? "الصورة السابقة" : "Previous photo"}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotoIdx((photoIdx - 1 + variantPhotos.length) % variantPhotos.length);
                      }}
                      className="absolute start-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-bone/25 text-bone transition hover:border-sand hover:text-sand md:start-7"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5 rotate-180 rtl:rotate-0" fill="none" aria-hidden="true">
                        <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      aria-label={lang === "ar" ? "الصورة التالية" : "Next photo"}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotoIdx((photoIdx + 1) % variantPhotos.length);
                      }}
                      className="absolute end-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-bone/25 text-bone transition hover:border-sand hover:text-sand md:end-7"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5 rtl:rotate-180" fill="none" aria-hidden="true">
                        <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Info */}
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="badge">
                  <span className="dot-live" />
                  {t("home.kicker")}
                </span>
                <span className="text-[9px] tracking-[0.18em] text-bone/60 uppercase">
                  {lang === "ar" ? "مصمّم في مصر" : "Designed in Egypt"}
                </span>
              </div>

              <h1 className="display mt-4 text-[clamp(2.1rem,4.4vw,3.5rem)]">
                {bi(product.name)}
              </h1>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="num text-[22px] leading-none tabular-nums">
                  {formatEGP(product.price, lang)}
                </span>
                {product.compareAt && (
                  <span className="num text-[13px] leading-none tabular-nums text-bone/55 line-through">
                    {formatEGP(product.compareAt, lang)}
                  </span>
                )}
                {product.compareAt && (
                  <span className="rounded-full bg-sand/15 px-2.5 py-1 text-[9px] tracking-[0.1em] text-sand">
                    {lang === "ar" ? "وفّر" : "Save"} {Math.round((1 - product.price / product.compareAt) * 100)}%
                  </span>
                )}
                {agg && agg.count > 0 && (
                  <a
                    href="#reviews"
                    role="img"
                    aria-label={`${agg.avg} / 5 · ${agg.count}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-bone/20 px-2.5 py-1 text-[10px] text-bone/70 transition hover:border-sand hover:text-sand"
                  >
                    <span aria-hidden="true" className="tracking-[0.08em] text-sand">
                      {"★".repeat(Math.round(agg.avg)) + "☆".repeat(5 - Math.round(agg.avg))}
                    </span>
                    <span className="num tabular-nums">
                      {agg.avg.toFixed(1)} ({agg.count})
                    </span>
                  </a>
                )}
              </div>

              <p className="mt-1.5 text-[11px] tracking-[0.1em] text-bone/65 uppercase">
                {bi(product.subtitle)} · {product.drop}
              </p>
              <p dir="ltr" className="num mt-1 text-start text-[9px] tracking-[0.18em] text-bone/65 uppercase">
                {lang === "ar" ? "كود القطعة" : "SKU"}: {sku}
              </p>

              <div className="mt-8 space-y-7">
                <div>
                  <div className="mb-3 flex items-center justify-between max-md:pe-14">
                    <span className="field-label !mb-0">
                      {t("common.color")} — {bi(color.name)}
                    </span>
                    <span className="text-[9px] tracking-[0.14em] text-bone/55 uppercase">
                      {lang === "ar"
                        ? product.colors.length === 1
                          ? "لون واحد"
                          : product.colors.length === 2
                            ? "لونان"
                            : `${localizedNumber(product.colors.length, lang)} ألوان`
                        : product.colors.length === 1
                          ? "1 colour"
                          : `${product.colors.length} colours`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 max-md:ps-14">
                    {product.colors.map((c, i) => (
                      <button
                        key={c.name.en}
                        onClick={() => {
                          setColorIdx(i);
                          setPhotoIdx(0);
                          setLightbox(false);
                          setStockErr(false);
                          const st = stockOf(product.colors[i], effectiveSize);
                          setQty((q) =>
                            Math.min(q, st !== undefined && st > 0 ? Math.min(9, st) : 9)
                          );
                        }}
                        title={bi(c.name)}
                        aria-label={bi(c.name)}
                        aria-pressed={colorIdx === i}
                        className={cx(
                          "h-7 w-7 rounded-full ring-1 ring-offset-2 ring-offset-ink transition",
                          colorIdx === i ? "ring-sand" : "ring-bone/20 hover:ring-bone/50"
                        )}
                        style={{ background: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                {!oneSize && (
                <div id="size-picker">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="field-label !mb-0">
                      {t("common.size")}
                      {!oneSize && !size && (
                        <span className="ms-2.5 normal-case tracking-normal text-bone/55">
                          {` — ${t("common.selectSize")}`}
                        </span>
                      )}
                    </span>
                    {!oneSize && (
                      <span className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            setGuideView("finder");
                            setGuide(true);
                          }}
                          className="inline-block py-1.5 text-[9.5px] tracking-[0.1em] text-sand underline decoration-sand/40 underline-offset-4 transition hover:text-bone"
                        >
                          {lang === "ar" ? "احسب مقاسي" : "Find my size"}
                        </button>
                        <button
                          onClick={() => {
                            setGuideView("chart");
                            setGuide(true);
                          }}
                          className="inline-block py-1.5 text-[9.5px] tracking-[0.1em] text-bone/70 underline decoration-bone/25 underline-offset-4 transition hover:text-bone"
                        >
                          {t("product.sizeGuide")}
                        </button>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        disabled={
                          product.soldOutSizes?.includes(s) || stockOf(color, s) === 0
                        }
                        title={
                          product.soldOutSizes?.includes(s) || stockOf(color, s) === 0
                            ? lang === "ar"
                              ? "نفدت"
                              : "Sold out"
                            : undefined
                        }
                        onClick={() => {
                          setSize(s);
                          setErr(false);
                          setStockErr(false);
                          const st = stockOf(color, s);
                          setQty((q) =>
                            Math.min(q, st !== undefined && st > 0 ? Math.min(9, st) : 9)
                          );
                        }}
                        className={cx(
                          "min-w-[52px] rounded-[2px] border px-3 py-3 text-[11px] tracking-[0.06em] transition",
                          size === s
                            ? "border-bone bg-bone text-ink"
                            : "border-bone/20 text-bone/65 hover:border-bone/60 hover:text-bone",
                          err && "border-[#b4543e]/70",
                          (product.soldOutSizes?.includes(s) || stockOf(color, s) === 0) &&
                            "cursor-not-allowed opacity-35 line-through"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  {err && (
                    <p className="mt-2 text-[11px] text-[#c17a63]">{t("common.selectSize")}</p>
                  )}
                  <RestockNotify key={colorIdx} product={product} extraSizes={zeroStockSizes} />
                  {trackedStock !== undefined && trackedStock > 0 && trackedStock <= 3 && (
                    <p className="mt-2 text-[10.5px] text-sand">
                      {lang === "ar"
                        ? `باقي ${trackedStock} بس بالمقاس ده`
                        : `Only ${trackedStock} left in this size`}
                    </p>
                  )}
                  {stockErr && (
                    <p className="mt-2 text-[11px] text-[#c17a63]">
                      {lang === "ar"
                        ? "العدد اللي طلبته أكبر من المتاح بالمقاس ده."
                        : "You asked for more than we have in this size."}
                    </p>
                  )}
                </div>
                )}

                {paused ? (
                  <div className="rounded-[3px] border border-sand/40 bg-sand/[0.08] px-4 py-3.5 text-[11.5px] leading-relaxed text-sand">
                    {lang === "ar"
                      ? "استقبال الأوردرات الجديدة متوقف مؤقتًا — بنرجع قريب. تقدر تكلمنا على واتساب لأي استفسار عن القطعة أو المقاس."
                      : "New orders are paused for now — we'll be back soon. Message us on WhatsApp for anything about this piece or sizing."}
                  </div>
                ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center justify-between gap-4 rounded-full border border-bone/20 px-4 py-3">
                    <button
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="grid min-h-11 min-w-11 place-items-center text-bone/55 transition hover:text-bone"
                      aria-label="-"
                    >
                      −
                    </button>
                    <span className="num w-5 text-center text-[12px] tabular-nums">{qty}</span>
                    <button
                      onClick={() => setQty((q) => Math.min(qtyCap, q + 1))}
                      disabled={qty >= qtyCap}
                      className="grid min-h-11 min-w-11 place-items-center text-bone/55 transition hover:text-bone disabled:opacity-30"
                      aria-label="+"
                    >
                      +
                    </button>
                  </div>
                  <button onClick={doAdd} className="btn btn-bone order-last w-full sm:order-none sm:w-auto sm:flex-1">
                    <span className="whitespace-nowrap">
                      {oneSize || size ? t("common.add") : t("common.selectSize")}
                    </span>
                    <span className="num hidden text-[11px] whitespace-nowrap opacity-60 sm:inline">
                      {formatEGP(product.price * qty, lang)}
                    </span>
                  </button>
                    <button
                      type="button"
                      data-testid="wishlist-toggle"
                    onClick={() => wishlistToggle(product.id)}
                    aria-pressed={wished}
                    aria-label={t("wishlist.toggle")}
                    className={`grid h-[48px] w-[48px] shrink-0 place-items-center rounded-full border transition ${
                      wished
                        ? "border-sand bg-sand text-ink"
                        : "border-bone/25 text-bone/70 hover:border-bone hover:text-bone"
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill={wished ? "currentColor" : "none"} aria-hidden>
                      <path d="M12 20.7C6.4 17 3 13.6 3 9.9 3 7.2 5.1 5 7.7 5c1.7 0 3.3.9 4.3 2.5C13 5.9 14.6 5 16.3 5 18.9 5 21 7.2 21 9.9c0 3.7-3.4 7.1-9 10.8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                    </svg>
                    </button>
                  </div>
                  <button onClick={doBuyNow} className="btn btn-outline w-full">
                    <span>{t("common.buyNow")}</span>
                  </button>
                  {(() => {
                    const st = stockOf(color, effectiveSize);
                    return st !== undefined && st > 0 && st <= 3 ? (
                      <p className="text-center text-[11px] font-medium text-sand">
                        {lang === "ar"
                          ? `باقي ${localizedNumber(st, lang)} بس من المقاس ده`
                          : `Only ${st} left in this size`}
                      </p>
                    ) : null;
                  })()}
                  {(() => {
                    let totalTracked = 0;
                    let trackedAny = false;
                    for (const c of product.colors)
                      for (const s of product.sizes) {
                        if (product.soldOutSizes?.includes(s)) continue;
                        const st = stockOf(c, s);
                        if (st !== undefined) {
                          trackedAny = true;
                          totalTracked += st;
                        }
                      }
                    return trackedAny && totalTracked > 0 ? (
                      <p className="text-center text-[10.5px] text-bone/70">
                        {lang === "ar"
                          ? `دفعة 001 محدودة — باقي ${localizedNumber(totalTracked, lang)} قطعة من الدفعة دي`
                          : `Drop 001 is a limited run — ${totalTracked} pieces left in this drop`}
                      </p>
                    ) : null;
                  })()}
                  <p className="text-center text-[10.5px] leading-relaxed text-bone/70">
                    {lang === "ar"
                      ? `شحن من ${formatEGP(shippingFrom, lang)} حسب المحافظة${settings?.freeShippingThreshold ? ` — مجاني فوق ${formatEGP(settings.freeShippingThreshold, lang)}` : ""} · الوصول المتوقع ${estimate} · استبدال خلال 14 يوم — أول استبدال مجاني`
                      : `Shipping from ${formatEGP(shippingFrom, lang)} by governorate${settings?.freeShippingThreshold ? ` — free over ${formatEGP(settings.freeShippingThreshold, lang)}` : ""} · expected ${estimate} · 14-day exchanges — the first one is free`}
                  </p>
                </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={waOrderUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#25D366]/55 px-3.5 py-2 text-[10.5px] font-medium text-[#8fe6b0] transition hover:bg-[#25D366] hover:text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                      <path d="M5 8h14l-1.2 12H6.2L5 8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                      <path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                    {lang === "ar" ? "اطلب على واتساب" : "Order on WhatsApp"}
                  </a>
                  <a
                    href={waAskUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#25D366]/55 px-3.5 py-2 text-[10.5px] font-medium text-[#8fe6b0] transition hover:bg-[#25D366] hover:text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                      <path d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    </svg>
                    {t("product.askSize")}
                  </a>
                  <a
                    href={waShareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-bone/20 px-3.5 py-2 text-[10.5px] font-medium text-bone/75 transition hover:border-sand hover:text-sand"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                      <path d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    </svg>
                    {t("product.shareWa")}
                  </a>
                  <a
                    href={fbShareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-bone/20 px-3.5 py-2 text-[10.5px] font-medium text-bone/75 transition hover:border-sand hover:text-sand"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                      <path d="M15.5 3.5H14a4 4 0 0 0-4 4v2.5H7.5v3.2H10v7.3h3.4v-7.3h2.5l.5-3.2h-3V7.6c0-.6.4-1 1-1h2.1V3.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                    </svg>
                    {t("product.shareFb")}
                  </a>
                  <button
                    type="button"
                    onClick={() => void copyProductLink()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-bone/20 px-3.5 py-2 text-[10.5px] font-medium text-bone/75 transition hover:border-sand hover:text-sand"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {t("product.copyLink")}
                  </button>
                </div>

                {!paused && (
                  <p className="flex items-center gap-2 text-[11px] text-bone/70">
                    <span className="h-1 w-1 shrink-0 rounded-full bg-sand" />
                    <span>
                      <span className="text-bone/50">
                        {lang === "ar" ? "التوصيل المتوقع" : "Estimated delivery"}
                      </span>{" "}
                      {estimate}
                    </span>
                  </p>
                )}

                <p className="text-[11px] leading-relaxed text-bone/55">
                  {lang === "ar"
                    ? `الشحن من ${formatEGP(shippingFrom, lang)} لـ ${formatEGP(maxZoneRate(settings), lang)} حسب المحافظة${settings?.freeShippingThreshold ? `، وشحن مجاني فوق ${formatEGP(settings.freeShippingThreshold, lang)}` : ""} — القاهرة والجيزة خلال ‎1–3‎ أيام عمل، وباقي المحافظات ‎3–5‎ أيام عمل.`
                    : `Shipping ${formatEGP(shippingFrom, lang)}–${formatEGP(maxZoneRate(settings), lang)} by governorate${settings?.freeShippingThreshold ? `, free over ${formatEGP(settings.freeShippingThreshold, lang)}` : ""} — 1–3 working days in Cairo & Giza, 3–5 working days elsewhere.`}
                </p>

                <p className="max-w-lg text-[13.5px] leading-relaxed text-bone/60">
                  {bi(product.story)}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 border-y border-bone/10 py-4">
                <div className="flex items-center gap-3 text-bone/65">
                  <TruckIcon />
                  <div>
                    <p className="text-[10.5px] text-bone/70">{t("checkout.standard")}</p>
                    <p className="text-[9.5px] text-bone/60">{t("checkout.standardTime")}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-bone/65">
                  <ReturnIcon />
                  <div>
                    <p className="text-[10.5px] text-bone/70">{t("footer.returns")}</p>
                    <p className="text-[9.5px] text-bone/60">{lang === "ar" ? "خلال 14 يوم" : "Within 14 days"}</p>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Row title={t("product.fit")} defaultOpen>
                  <p>{bi(product.fit)}</p>
                  {product.modelFit && (
                    <p className="mt-2 text-bone/70">
                      {t("product.modelWears")} {bi(product.modelFit)}
                    </p>
                  )}
                  {!oneSize && <p className="mt-2 text-bone/60">{t("size.note")}</p>}
                  {!oneSize && (
                    <div className="mt-6 space-y-6">
                      <SizeChartTable kind={guideKind} compact />
                      <Link
                        href="/size-guide"
                        className="link-line inline-block text-[11px] text-bone/70"
                      >
                        {t("product.sizeGuide")}
                      </Link>
                    </div>
                  )}
                </Row>
                <Row title={t("product.fabric")}>
                  <p>{bi(product.fabric)}</p>
                  <p className="mt-2">{t("product.care")}: {bi(product.care)}</p>
                </Row>
                <Row title={t("product.details")}>
                  <ul className="space-y-1.5">
                    {product.details.map((d, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sand" />
                        <span>{bi(d)}</span>
                      </li>
                    ))}
                  </ul>
                </Row>
                <Row title={t("product.shipping")}>
                  <p>{t("product.shippingCopy")}</p>
                </Row>
              </div>

              <p className="mt-6 flex items-center gap-2 text-[9.5px] tracking-[0.12em] text-bone/55 uppercase">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
                  <rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.2" />
                </svg>
                {t("product.secure")}
              </p>
            </div>
          </div>

          <CompleteLook product={product} selectedSize={size} />

          <Reviews productId={product.id} />

          <div className="mt-20 border-t border-bone/10 pt-12 md:mt-28">
            <div className="mb-8 flex items-end justify-between">
              <h2 className="display text-h3">{t("product.alsoLike")}</h2>
              <Link href="/shop" className="link-line hidden text-bone/60 sm:inline-block">
                {t("home.allPieces")}
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">
              {related.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {addedOpen && (
        <div
          role="dialog"
          aria-label={t("common.added")}
          className="fixed inset-x-4 bottom-24 z-[260] sm:inset-x-auto sm:end-6 sm:w-[380px]"
        >
          <div className="border border-bone/15 bg-[#0d0d10]/98 p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-sand">{t("common.added")}</p>
                <p className="display mt-1 truncate text-[16px]">{bi(product.name)}</p>
                <p className="mt-0.5 text-[11px] text-bone/70">
                  {bi(color.name)} · {oneSize ? product.sizes[0] : size} · ×{qty} —{" "}
                  {formatEGP(product.price * qty, lang)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddedOpen(false)}
                aria-label={t("common.close")}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-bone/20 text-bone/60 transition hover:border-bone hover:text-bone"
              >
                <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setAddedOpen(false)} className="btn btn-outline">
                <span>{t("cart.continue")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddedOpen(false);
                  router.push("/checkout");
                }}
                className="btn btn-bone"
              >
                <span>{t("cart.checkout")}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        inert={!showBar}
        data-buy-bar="product"
        className={`fixed inset-x-0 bottom-0 z-[60] hidden border-t border-bone/12 bg-ink/92 backdrop-blur-xl transition-transform duration-500 md:block ${showBar ? "translate-y-0" : "pointer-events-none translate-y-full"}`}
      >
        <div className="wrap flex items-center justify-between gap-6 py-3">
          <div className="flex min-w-0 items-center gap-4">
            <span
              className="h-7 w-7 shrink-0 rounded-full ring-1 ring-bone/25"
              style={{ background: color.hex }}
              aria-hidden
            />
            <div className="min-w-0">
              <p className="truncate text-[12px] text-bone/70">
                {bi(product.name)}
                {size ? ` · ${size}` : ""}
              </p>
              <p className="num text-[14px] tabular-nums">
                {formatEGP(product.price * qty, lang)}
              </p>
            </div>
          </div>
          {paused ? (
            <p className="text-[11.5px] text-sand">
              {lang === "ar" ? "الأوردرات متوقفة مؤقتًا — بنرجع قريب." : "Orders are paused for now — back soon."}
            </p>
          ) : (
          <div className="flex shrink-0 items-center gap-3">
            <button onClick={doAdd} className="btn btn-bone !px-6 !py-3">
              <span>{oneSize || size ? t("common.add") : t("common.selectSize")}</span>
            </button>
            <button onClick={doBuyNow} className="btn btn-outline !px-6 !py-3">
              <span>{t("common.buyNow")}</span>
            </button>
          </div>
          )}
        </div>
      </div>

      <div className="bottom-dock fixed inset-x-0 bottom-0 z-[70] border-t border-bone/12 bg-ink md:hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] text-bone/60">
              {bi(product.name)}
              {size ? ` · ${size}` : ""}
            </p>
            <p className="num text-[15px] tabular-nums">{formatEGP(product.price, lang)}</p>
          </div>
          {paused ? (
            <p className="shrink-0 text-[11px] text-sand">
              {lang === "ar" ? "الأوردرات متوقفة مؤقتًا" : "Orders paused for now"}
            </p>
          ) : (
            <button onClick={doAdd} className="btn btn-bone shrink-0 !px-6 !py-3">
              <span>{oneSize ? t("common.add") : size ? t("common.add") : t("common.selectSize")}</span>
            </button>
          )}
        </div>
      </div>

      <SizeGuide
        open={guide}
        onClose={() => setGuide(false)}
        kind={guideKind}
        sizes={product.sizes}
        availableSizes={product.sizes.filter(
          (s) => !product.soldOutSizes?.includes(s) && stockOf(color, s) !== 0
        )}
        initialView={guideView}
        onPick={(s) => {
          setSize(s);
          setErr(false);
          setStockErr(false);
          const st = stockOf(color, s);
          setQty((q) => Math.min(q, st !== undefined && st > 0 ? Math.min(9, st) : 9));
          setGuide(false);
          push(lang === "ar" ? `اتختار مقاس ${s}` : `Size ${s} selected`);
        }}
      />
    </>
  );
}
