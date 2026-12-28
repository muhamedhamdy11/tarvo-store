"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { useOverlayBack } from "@/lib/useOverlayBack";
import { useLang } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { formatEGP, cx, localizedNumber } from "@/lib/format";
import { stockOf } from "@/lib/data";
import { BRAND, resolveSocialLinks } from "@/lib/data";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { Mark } from "./Logo";
import { ProductVisual } from "./ProductVisual";

export function CartDrawer() {
  const {
    items,
    open,
    setOpen,
    remove,
    setQty,
    totals,
    promo,
    promoInput,
    setPromoInput,
    applyPromo,
    promoMinFor,
    removePromo,
    note,
    setNote,
  } = useCart();
  const { t, bi, lang, dir } = useLang();
  const { settings } = useCatalogMeta();
  const paused = settings?.orderingPaused === true;
  const socialLinks = resolveSocialLinks(settings);
  const codFee = settings?.codFee ?? BRAND.codFee;
  const freeShipThreshold = settings?.freeShippingThreshold ?? 0;
  const { push } = useToast();
  const [promoError, setPromoError] = useState("");
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 120);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open, setOpen]);

  // The phone back gesture closes the bag rather than leaving the page.
  useOverlayBack(open, () => setOpen(false));

  const products = useCatalog();
  const suggestions = products.filter(
    (product) => !items.some((item) => item.product.id === product.id)
  ).slice(0, 2);
  // The bag cannot know the governorate either, so it shows the same range the
  // product page shows instead of a dated window checkout would contradict.
  const estimate =
    lang === "ar"
      ? "من 1 لـ 5 أيام عمل حسب محافظتك"
      : "1–5 working days, depending on your governorate";

  const shareText = [
    lang === "ar" ? "مرحبًا TARVO، هذه القطع في سلة التسوق الخاصة بي:" : "Hi TARVO, here's my bag:",
    ...items.map(
      ({ line, product }) =>
        `• ${bi(product.name)} — ${line.size} ×${line.qty} — ${formatEGP(product.price * line.qty, lang)}`
    ),
    `${lang === "ar" ? "الإجمالي" : "Total"}: ${formatEGP(totals.total, lang)}`,
  ].join("\n");
  const shareUrl = `${socialLinks.whatsappUrl}?text=${encodeURIComponent(shareText)}`;

  const submitPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const result = applyPromo(promoInput);
    if (result === "ok") {
      setPromoError("");
      push(t("toast.promo"));
    } else if (result === "min") {
      setPromoError(
        t("cart.promoMin").replace(
          "{count}",
          localizedNumber(promoMinFor(promoInput) ?? totals.promoMinItems ?? 3, lang)
        )
      );
    } else {
      setPromoError(t("cart.promoInvalid"));
    }
  };

  return (
    <div
      className={cx("fixed inset-0 z-[250]", open ? "visible" : "invisible")}
      inert={!open}
      data-drawer-open={open}
    >
      <div
        className={cx(
          "absolute inset-0 bg-[#050506]/70 backdrop-blur-[3px] transition-opacity duration-500",
          open ? "opacity-100" : "opacity-0"
        )}
        onClick={() => setOpen(false)}
      />

      <aside
        ref={panelRef}
        className="drawer-panel absolute inset-y-0 end-0 flex w-full max-w-[470px] flex-col border-s border-bone/10 bg-[#0b0b0d]"
        style={{
          transform: open
            ? "none"
            : `translateX(${dir === "rtl" ? "-100%" : "100%"})`,
        }}
        role="dialog"
        aria-modal="true"
        aria-label={t("cart.title")}
      >
        <div className="flex items-center justify-between border-b border-bone/10 px-5 py-5 md:px-7">
          <h2 className="flex items-baseline gap-3 text-[13px] tracking-[0.18em] uppercase">
            {t("cart.title")}
            <span className="num text-[11px] tabular-nums text-sand">
              ({totals.count})
            </span>
          </h2>
          <button
            ref={closeRef}
            onClick={() => setOpen(false)}
            className="grid h-9 w-9 place-items-center rounded-full border border-bone/15 text-bone/60 transition hover:rotate-90 hover:border-bone/50 hover:text-bone"
            aria-label={t("common.close")}
          >
            <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <Mark className="h-12 w-12 text-sand/40" strokeWidth={1.4} />
            <p className="display mt-6 text-[26px]">{t("cart.empty")}</p>
            <Link
              href="/shop"
              onClick={() => setOpen(false)}
              className="btn btn-outline mt-8"
            >
              <span>{t("cart.emptyCta")}</span>
            </Link>
          </div>
        ) : (
          <>

            <div className="flex-1 overflow-y-auto px-5 md:px-7">
              <ul>
                {items.map(({ line, product }) => {
                  const color =
                    product.colors.find((c) => c.name.en === line.color) ||
                    product.colors[0];
                  // A tracked size caps the stepper at what is actually left;
                  // an untracked one keeps the old limit of nine.
                  const tracked = stockOf(color, line.size);
                  const lineMax = tracked === undefined ? 9 : Math.max(1, Math.min(9, tracked));
                  return (
                    <li key={line.key} className="flex gap-4 border-b border-bone/10 py-5">
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={() => setOpen(false)}
                        className="h-[104px] w-[84px] shrink-0 overflow-hidden rounded-[2px]"
                      >
                        <ProductVisual
                          product={product}
                          color={color.hex}
                          showMeta={false}
                          className="h-full w-full"
                        />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              href={`/product/${product.slug}`}
                              onClick={() => setOpen(false)}
                              className="display block truncate text-[16px] hover:text-sand"
                            >
                              {bi(product.name)}
                            </Link>
                            <p className="mt-0.5 text-[9.5px] tracking-[0.14em] text-bone/65 uppercase">
                              {bi(color.name)} · {line.size}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              remove(line.key);
                              push(t("toast.removed"));
                            }}
                            className="-me-1.5 -mt-1 grid h-11 w-11 shrink-0 place-items-center text-bone/70 transition hover:text-bone"
                            aria-label={t("common.remove")}
                          >
                            <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
                              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                            </svg>
                          </button>
                        </div>

                        <div className="mt-auto flex items-end justify-between pt-3">
                          <div className="flex items-center gap-3 rounded-full border border-bone/15 px-3 py-1">
                            <button
                              onClick={() => setQty(line.key, line.qty - 1)}
                              className="grid min-h-11 min-w-11 place-items-center text-bone/60 transition hover:text-bone"
                              aria-label={lang === "ar" ? "تقليل الكمية" : "Decrease quantity"}
                            >
                              −
                            </button>
                            <span className="num w-4 text-center text-[11px] tabular-nums">
                              {line.qty}
                            </span>
                            <button
                              onClick={() => setQty(line.key, line.qty + 1)}
                              disabled={line.qty >= lineMax}
                              className="grid min-h-11 min-w-11 place-items-center text-bone/60 transition hover:text-bone disabled:cursor-not-allowed disabled:text-bone/25"
                              aria-label={lang === "ar" ? "زيادة الكمية" : "Increase quantity"}
                            >
                              +
                            </button>
                          </div>
                          <span className="num text-[12px] tabular-nums text-bone/80">
                            {formatEGP(product.price * line.qty, lang)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {suggestions.length > 0 && (
                <div className="border-b border-bone/10 py-5">
                  <p className="field-label">
                    {lang === "ar" ? "أكمل الإطلالة" : "Complete the look"}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {suggestions.map((product) => (
                      <Link
                        key={product.id}
                        href={`/product/${product.slug}`}
                        onClick={() => setOpen(false)}
                        className="group flex min-w-0 items-center gap-2.5"
                      >
                        <div className="h-[58px] w-[46px] shrink-0 overflow-hidden rounded-[2px]">
                          <ProductVisual
                            product={product}
                            showMeta={false}
                            className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="display truncate text-[12.5px] group-hover:text-sand">
                            {bi(product.name)}
                          </p>
                          <p className="num mt-0.5 text-[9.5px] tabular-nums text-bone/75">
                            {formatEGP(product.price, lang)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={submitPromo} className="pt-5">
                <label className="field-label" htmlFor="promo">
                  {t("cart.promo")}
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="promo"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase());
                      setPromoError("");
                    }}
                    placeholder={t("cart.promoPlaceholder")}
                    className="field card-field flex-1 !py-2 text-[12px] tracking-[0.12em]"
                    disabled={Boolean(promo)}
                  />
                  {promo ? (
                    <button
                      type="button"
                      onClick={() => {
                        removePromo();
                        setPromoInput("");
                      }}
                      className="-my-2 px-1 py-2 text-[9.5px] tracking-[0.14em] text-sand uppercase underline underline-offset-4"
                    >
                      {t("common.remove")}
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="-my-2 px-1 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:text-bone"
                    >
                      {t("common.apply")}
                    </button>
                  )}
                </div>
                {promoError && (
                  <p className="mt-2 text-[11px] text-[#c17a63]">{promoError}</p>
                )}
                {promo && totals.promoValid && (
                  <p className="mt-2 text-[11px] text-sand">
                    {promo} — {t("common.applied")}
                  </p>
                )}
              </form>

              <div className="pt-5 pb-6">
                <label className="field-label" htmlFor="note">
                  {t("cart.notes")}
                </label>
                <textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("cart.notesPlaceholder")}
                  rows={2}
                  className="field resize-none !py-2 text-[12px]"
                />
              </div>
            </div>

            <div className="border-t border-bone/10 bg-[#0b0b0d] px-5 py-5 md:px-7">
              <div className="flex items-center justify-between text-[11px] text-bone/55">
                <span>{t("common.subtotal")}</span>
                <span className="num tabular-nums text-bone">
                  {formatEGP(totals.subtotal, lang)}
                </span>
              </div>
              {totals.discount > 0 && (
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-sand">
                  <span>{t("common.discount")}</span>
                  <span className="num tabular-nums">
                    −{formatEGP(totals.discount, lang)}
                  </span>
                </div>
              )}
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-bone/55">
                <span>{t("common.shipping")}</span>
                <span className="num tabular-nums">
                  {totals.shipping === 0
                    ? t("common.free")
                    : lang === "ar"
                      ? `من ${formatEGP(totals.shipping, lang)}`
                      : `from ${formatEGP(totals.shipping, lang)}`}
                </span>
              </div>
              <p className="mt-1 text-[9px] text-bone/60">
                {lang === "ar"
                  ? "الشحن النهائي حسب المحافظة بيتحسب في صفحة الدفع."
                  : "Final shipping by governorate is calculated at checkout."}
              </p>
              {freeShipThreshold > 0 && totals.subtotal > 0 && totals.subtotal < freeShipThreshold && (
                <p className="mt-1 text-[9.5px] text-sand">
                  {lang === "ar"
                    ? `باقي لك ${formatEGP(freeShipThreshold - totals.subtotal, lang)} للشحن المجاني`
                    : `${formatEGP(freeShipThreshold - totals.subtotal, lang)} away from free shipping`}
                </p>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-bone/10 pt-4">
                <span className="text-[11px] tracking-[0.16em] uppercase">
                  {lang === "ar" ? "الإجمالي التقديري" : "Estimated total"}
                </span>
                <span className="num text-[18px] tabular-nums">
                  {formatEGP(totals.total, lang)}
                </span>
              </div>

              <p className="mt-3 flex items-center justify-between gap-3 text-[9.5px] tracking-[0.08em] text-bone/60">
                <span>{lang === "ar" ? "الوصول المتوقع" : "Estimated delivery"}</span>
                <span className="text-bone/75">{estimate}</span>
              </p>

              <p className="mt-1.5 text-[9.5px] leading-relaxed text-bone/70">
                {bi({
                  en: `Cash-on-delivery fee ${formatEGP(codFee, lang)} is added at checkout.`,
                  ar: `رسوم الدفع عند الاستلام ${formatEGP(codFee, lang)} بتتضاف في الدفع.`,
                })}
              </p>

              {paused ? (
                <p className="mt-5 rounded-[3px] border border-sand/40 bg-sand/[0.08] px-4 py-3 text-center text-[11.5px] leading-relaxed text-sand">
                  {bi({
                    en: "New orders are paused for now — we'll be back soon. Your bag is saved.",
                    ar: "استقبال الأوردرات الجديدة متوقف مؤقتًا — بنرجع قريب. السلة محفوظة عندك.",
                  })}
                </p>
              ) : (
                <Link
                  href="/checkout"
                  onClick={() => setOpen(false)}
                  className="btn btn-bone mt-5 w-full"
                >
                  <span>{t("cart.checkout")}</span>
                  <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
                    <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              )}
              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-[#25D366]/50 bg-[#25D366]/10 px-5 py-3 text-[11px] font-medium tracking-[0.08em] text-[#4ce080] uppercase transition hover:bg-[#25D366]/20"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
                  <path
                    d="M20 11.6a8 8 0 1 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
                {t("cart.share")}
              </a>
              <button onClick={() => setOpen(false)} className="btn btn-outline mt-3 w-full">
                <span>{t("cart.continue")}</span>
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
