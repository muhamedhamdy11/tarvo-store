"use client";

import { useMemo, useState } from "react";
import { availableSize, promoAmount } from "@/lib/data";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { formatEGP, localizedNumber } from "@/lib/format";
import { ProductVisual } from "../ProductVisual";

export function SetBuilder() {
  const { t, bi, lang } = useLang();
  const { addMany } = useCart();
  const { push } = useToast();
  const products = useCatalog();
  const { promos = [], settings } = useCatalogMeta();
  const [picked, setPicked] = useState<string[]>([]);
  const paused = settings?.orderingPaused === true;
  const [sizes, setSizes] = useState<Record<string, string>>({});

  const setRule = promos.find(
    (p) =>
      p.code === "SET15" &&
      p.active &&
      !(p.expiresAt && Date.parse(p.expiresAt) < Date.now()) &&
      (p.minItems ?? 3) <= 3 &&
      (p.amount || p.percent)
  );
  const setDiscountLabel = setRule
    ? setRule.amount
      ? formatEGP(setRule.amount, lang)
      : `${localizedNumber(setRule.percent ?? 0, lang)}%`
    : "";
  const setCopy = setRule
    ? t("home.setCopy").replace("{discount}", setDiscountLabel)
    : bi({
        en: "Choose any three pieces for your week. One decision, one week of outfits.",
        ar: "اختار 3 قطع لأسبوعك. قرار واحد، ولبس أسبوع كامل.",
      });
  const setAddLabel = setRule
    ? t("home.setAdd").replace("{discount}", setDiscountLabel)
    : bi({ en: "Add set to bag", ar: "ضيف الطقم للسلة" });

  const selected = useMemo(
    () => picked.map((id) => products.find((p) => p.id === id)!).filter(Boolean),
    [picked, products]
  );

  const defaultSize = (id: string) => {
    const p = products.find((x) => x.id === id);
    if (!p) return "M";
    return availableSize(p);
  };

  const toggle = (id: string) => {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((p) => p !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
    setSizes((prev) => ({ ...prev, [id]: prev[id] || defaultSize(id) }));
  };

  const subtotal = selected.reduce((sum, p) => sum + p.price, 0);
  const discount = setRule ? promoAmount(setRule, subtotal) : 0;
  const total = subtotal - discount;
  const ready = selected.length === 3;

  const addSet = () => {
    if (!ready) return;
    addMany(
      selected.map((p) => ({
        id: p.id,
        size: sizes[p.id] || defaultSize(p.id),
        color: p.colors[0].name.en,
      }))
    );
    push(t("toast.added"));
    setPicked([]);
    setSizes({});
  };

  if (paused) return null;

  return (
    <section id="set" className="section relative overflow-hidden">
      <div className="hero-glow opacity-50" aria-hidden="true" />
      <div className="wrap relative">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between" data-reveal>
          <div>
            <p className="eyebrow mb-5">{t("home.setKicker")}</p>
            <h2 className="display whitespace-pre-line text-h2">{t("home.setTitle")}</h2>
          </div>
          <div className="max-w-sm">
            <p className="lead">{setCopy}</p>
            <div className="mt-5 flex items-center gap-3">
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`grid h-7 w-7 place-items-center rounded-full border text-[9px] transition ${
                      i < picked.length
                        ? "border-sand bg-sand text-ink"
                        : "border-bone/20 bg-ink text-bone/75"
                    }`}
                  >
                    {localizedNumber(i + 1, lang)}
                  </span>
                ))}
              </div>
              <span className="text-[10px] tracking-[0.14em] text-bone/65 uppercase">
                {lang === "ar"
                  ? `اخترت ${localizedNumber(picked.length, lang)} من 3`
                  : `${picked.length} of 3 picked`}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-[1.15fr_0.85fr] md:gap-10 lg:gap-12">
          <div className="border-t border-bone/10" data-reveal>
            {products.map((p) => {
              const active = picked.includes(p.id);
              const disabled = !active && picked.length >= 3;
              return (
                <button
                  key={p.id}
                  onClick={() => toggle(p.id)}
                  disabled={disabled}
                  aria-pressed={active}
                  className={`group flex w-full items-center gap-4 border-b border-bone/10 py-3.5 text-start transition ${
                    disabled ? "opacity-30" : "hover:bg-bone/[0.03]"
                  }`}
                >
                  <span className="relative h-[64px] w-[52px] shrink-0 overflow-hidden rounded-[2px]">
                    <ProductVisual product={p} showMeta={false} className="h-full w-full" />
                    {active && (
                      <span className="absolute inset-0 grid place-items-center bg-ink/50 backdrop-blur-[1px]">
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-sand text-[10px] text-ink">
                          ✓
                        </span>
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="display block truncate text-[17px]">{bi(p.name)}</span>
                    <span className="mt-0.5 block text-[10px] tracking-[0.1em] text-bone/65 uppercase">
                      {bi(p.subtitle)}
                    </span>
                  </span>
                  <span className="num shrink-0 text-[12px] tabular-nums text-bone/75">
                    {formatEGP(p.price, lang)}
                  </span>
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[12px] transition ${
                      active
                        ? "border-sand bg-sand text-ink"
                        : "border-bone/20 text-bone/65 group-hover:border-bone/50"
                    }`}
                    aria-hidden
                  >
                    {active ? "−" : "+"}
                  </span>
                </button>
              );
            })}
            <p className="mt-4 text-[10.5px] leading-relaxed text-bone/70">
              {lang === "ar"
                ? "اختر مقاس كل قطعة من القائمة بجوارها."
                : "Pick a size for each piece from its list."}
            </p>
          </div>

          <div className="lg:sticky lg:top-24" data-reveal="right">
            <div className="border border-bone/12 bg-[#0c0c0f] p-5 md:p-7">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] tracking-[0.2em] text-bone/70 uppercase">
                  {t("home.setTitle").split("\n")[0]}
                </h3>
                {setRule && (
                  <span className="badge border-sand/40 text-sand">
                    −{setRule.amount ? formatEGP(setRule.amount, lang) : `${localizedNumber(setRule.percent ?? 0, lang)}%`}
                  </span>
                )}
              </div>

              <div className="mt-5 space-y-2.5">
                {[0, 1, 2].map((slot) => {
                  const p = selected[slot];
                  return (
                    <div
                      key={slot}
                      className={`flex items-center gap-3 rounded-[3px] border p-2.5 transition ${
                        p ? "border-bone/15 bg-bone/[0.03]" : "border-dashed border-bone/12"
                      }`}
                    >
                      <div className="h-[58px] w-[46px] shrink-0 overflow-hidden rounded-[2px]">
                        {p ? (
                          <ProductVisual product={p} showMeta={false} className="h-full w-full" />
                        ) : (
                          <div className="grid h-full w-full place-items-center bg-bone/[0.03] text-[14px] text-bone/55">
                            {localizedNumber(slot + 1, lang)}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {p ? (
                          <>
                            <p className="display truncate text-[14px]">{bi(p.name)}</p>
                            <select
                              value={sizes[p.id] || defaultSize(p.id)}
                              onChange={(e) =>
                                setSizes((prev) => ({ ...prev, [p.id]: e.target.value }))
                              }
                              className="mt-1 w-full bg-transparent text-[10px] text-bone/75 focus:outline-none"
                              aria-label={t("common.size")}
                            >
                              {p.sizes.map((s) => (
                                <option
                                  key={s}
                                  value={s}
                                  disabled={p.soldOutSizes?.includes(s) || p.colors[0].stock?.[s] === 0}
                                  className="bg-ink text-bone"
                                >
                                  {t("common.size")}: {s}
                                  {p.soldOutSizes?.includes(s) || p.colors[0].stock?.[s] === 0 ? ` — ${lang === "ar" ? "نفدت" : "Sold out"}` : ""}
                                </option>
                              ))}
                            </select>
                          </>
                        ) : (
                          <span className="text-[10.5px] text-bone/70">{t("home.setPick")}</span>
                        )}
                      </div>
                      <span className="num text-[11px] tabular-nums text-bone/75">
                        {p ? formatEGP(p.price, lang) : ""}
                      </span>
                    </div>
                  );
                })}
              </div>

              {setRule && !ready && (
                <p className="mt-3 text-[10px] leading-relaxed text-sand">
                  {lang === "ar"
                    ? `اختار ${localizedNumber(3 - picked.length, lang)} قطع كمان وخصم ${setDiscountLabel} بيتطبق تلقائي.`
                    : `Pick ${3 - picked.length} more and the ${setDiscountLabel} discount applies automatically.`}
                </p>
              )}
              {setRule && ready && (
                <p className="mt-3 text-[10px] leading-relaxed text-sand">
                  {lang === "ar"
                    ? `✓ خصم ${setDiscountLabel} اتطبق على الطقم — هتلاقيه في السلة.`
                    : `✓ The ${setDiscountLabel} discount is applied to the set in your bag.`}
                </p>
              )}

              <div className="mt-5 space-y-1.5 border-t border-bone/10 pt-4 text-[11px] text-bone/70">
                <div className="flex justify-between">
                  <span>{t("common.subtotal")}</span>
                  <span className="num tabular-nums">{formatEGP(subtotal, lang)}</span>
                </div>
                {setRule && (
                  <div className="flex justify-between text-sand">
                    <span>{t("common.discount")} ({setDiscountLabel})</span>
                    <span className="num tabular-nums">−{formatEGP(discount, lang)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[10px] text-bone/70">
                  <span>{t("common.shipping")}</span>
                  <span>{lang === "ar" ? "يُحسب عند الدفع" : "Calculated at checkout"}</span>
                </div>
              </div>

              <div className="mt-3 flex items-baseline justify-between border-t border-bone/10 pt-3">
                <span className="text-[10px] tracking-[0.18em] uppercase">{t("common.total")}</span>
                <span className="num text-[21px] tabular-nums">{formatEGP(total, lang)}</span>
              </div>

              <button
                onClick={addSet}
                disabled={!ready}
                className="btn btn-bone mt-5 w-full"
              >
                <span>{setAddLabel}</span>
                <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
                  <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
