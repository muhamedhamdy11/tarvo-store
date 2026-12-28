"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { useLang } from "@/lib/i18n";
import { piecesWord, localizedNumber } from "@/lib/format";
import { ProductCard } from "../ProductCard";
import { WaitlistForm } from "@/components/WaitlistForm";

type Gender = "all" | "men" | "women" | "unisex";
type Sort = "featured" | "newest" | "low" | "high";

export function ShopClient() {
  const { t, bi, lang } = useLang();
  const products = useCatalog();
  const { categories, settings } = useCatalogMeta();
  const paused = settings?.orderingPaused === true;
  const visibleCats = categories.filter((c) => !c.hidden && c.key !== "all");
  const [gender, setGender] = useState<Gender>("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<Sort>("featured");
  const [colour, setColour] = useState<string | null>(null);
  const allColours = useMemo(() => {
    const map = new Map<string, { en: string; ar: string; hex: string }>();
    for (const p of products)
      for (const c of p.colors)
        if (!map.has(c.name.en))
          map.set(c.name.en, { en: c.name.en, ar: c.name.ar, hex: c.hex });
    return [...map.values()];
  }, [products]);

  // Filter links (/shop?g=men&c=tops) are applied on the client so the shop
  // route itself stays static/ISR (no server-side searchParams read).
  const [urlReady, setUrlReady] = useState(false);
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const g = sp.get("g");
    const c = sp.get("c");
    const col = sp.get("color");
    const s = sp.get("sort");
    if (g === "men" || g === "women" || g === "unisex") setGender(g);
    if (c && visibleCats.some((cat) => cat.key === c)) setCategory(c);
    if (col && allColours.some((ac) => ac.en === col)) setColour(col);
    if (s === "newest" || s === "low" || s === "high") setSort(s);
    setUrlReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Whatever is filtered stays in the address bar, so the view can be shared,
  // reloaded and returned to without starting over.
  useEffect(() => {
    if (!urlReady) return;
    const sp = new URLSearchParams(window.location.search);
    const put = (key: string, value: string | null) => {
      if (value) sp.set(key, value);
      else sp.delete(key);
    };
    put("g", gender === "all" ? null : gender);
    put("c", category === "all" ? null : category);
    put("color", colour);
    put("sort", sort === "featured" ? null : sort);
    const qs = sp.toString();
    const next = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (next !== current) window.history.replaceState(null, "", next);
  }, [urlReady, gender, category, colour, sort]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (gender !== "all") list = list.filter((p) => p.gender === gender || p.gender === "unisex");
    if (category !== "all") list = list.filter((p) => p.category === category);
    if (colour) list = list.filter((p) => p.colors.some((c) => c.name.en === colour));
    if (sort === "newest") list.reverse();
    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    return list;
  }, [gender, category, sort, colour, products]);

  const hasGendered = products.some((p) => p.gender !== "unisex");
  const genderOptions: Array<{ key: Gender; label: string }> = [
    { key: "all", label: bi({ en: "All", ar: "الكل" }) },
    { key: "women", label: t("nav.women") },
    { key: "men", label: t("nav.men") },
    { key: "unisex", label: bi({ en: "Unisex", ar: "للجنسين" }) },
  ];

  return (
    <section className="pb-24 pt-[112px] md:pt-[132px]">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-6 border-b border-bone/10 pb-8 md:flex-row md:items-end">
          <div>
            <p className="eyebrow mb-4">
              <span className="dot-live" />
              {t("home.kicker")}
            </p>
            <h1 className="display text-h2">
              {t("shop.title")}
              <span className="text-sand">.</span>
            </h1>
          </div>
          <p className="lead max-w-sm md:text-end">{t("shop.copy")}</p>
        </div>
      </div>

      <div className="sticky top-[var(--header-h)] z-40 mt-5 border-y border-bone/10 bg-ink/85 backdrop-blur-xl">
        <div className="wrap flex flex-col gap-2 py-2.5 md:flex-row md:items-center md:justify-between md:gap-4 md:py-3.5">
          <div className="relative min-w-0 md:flex-1">
          <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory items-center gap-1.5 overflow-x-auto px-1 py-0.5 [&>*]:snap-start">
            {hasGendered &&
              genderOptions.map((g) => (
              <button
                key={g.key}
                onClick={() => setGender(g.key)}
                aria-pressed={gender === g.key}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[10px] tracking-[0.1em] transition ${
                  gender === g.key
                    ? "bg-bone text-ink"
                    : "border border-bone/15 text-bone/55 hover:border-bone/40 hover:text-bone"
                }`}
              >
                {g.label}
              </button>
            ))}
            <span className="mx-2 h-4 w-px shrink-0 bg-bone/15" />
            <button
              onClick={() => setCategory("all")}
              aria-pressed={category === "all"}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[10px] tracking-[0.1em] transition ${
                category === "all"
                  ? "bg-bone text-ink"
                  : "text-bone/70 hover:text-bone"
              }`}
            >
              {bi({ en: "All pieces", ar: "كل القطع" })}
            </button>
            {visibleCats.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                aria-pressed={category === c.key}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[10px] tracking-[0.1em] transition ${
                  category === c.key
                    ? "bg-bone text-ink"
                    : "text-bone/70 hover:text-bone"
                }`}
              >
                {bi(c.label)}
              </button>
            ))}
            {allColours.length > 1 && (
              <>
                <span className="mx-2 h-4 w-px shrink-0 bg-bone/15" />
                {allColours.map((ac) => (
                  <button
                    key={ac.en}
                    type="button"
                    onClick={() => setColour((prev) => (prev === ac.en ? null : ac.en))}
                    aria-pressed={colour === ac.en}
                    aria-label={bi(ac)}
                    title={bi(ac)}
                    className={`h-6 w-6 shrink-0 rounded-full ring-1 ring-offset-2 ring-offset-ink transition ${colour === ac.en ? "ring-sand" : "ring-bone/25 hover:ring-bone/60"}`}
                    style={{ background: ac.hex }}
                  />
                ))}
              </>
            )}
          </div>
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-ink to-transparent md:hidden" />
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-ink to-transparent md:hidden" />
          </div>

          <div className="flex shrink-0 items-center justify-between gap-4 md:justify-end">
            <span className="text-[9.5px] tracking-[0.16em] text-bone/60 uppercase">
              {localizedNumber(filtered.length, lang)} {piecesWord(filtered.length, lang)}
            </span>
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="appearance-none rounded-full border border-bone/15 bg-transparent py-1.5 ps-3 pe-8 text-[10px] tracking-[0.06em] text-bone/70 focus:outline-none"
                aria-label={t("shop.sort")}
              >
                <option value="featured" className="bg-ink">{t("shop.sortFeatured")}</option>
                <option value="newest" className="bg-ink">{t("shop.sortNewest")}</option>
                <option value="low" className="bg-ink">{t("shop.sortLow")}</option>
                <option value="high" className="bg-ink">{t("shop.sortHigh")}</option>
              </select>
              <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-bone/65">
                <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
                  <path d="m2 4.5 4 4 4-4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap mt-10">
        {paused && (
          <div className="mb-8 border-s-2 border-sand/60 bg-bone/[0.04] px-4 py-4">
            <p className="flex items-center gap-3 text-[12px] leading-relaxed text-bone/75">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sand" />
              {lang === "ar"
                ? "استقبال الأوردرات الجديدة متوقف مؤقتًا — بنرجع قريب. تقدر تكلمنا على واتساب في أي وقت."
                : "New orders are paused for now — back soon. Message us on WhatsApp any time."}
            </p>
            {/* While orders are paused the waitlist is the one thing a visitor
                can still do here, so it sits under the notice instead of
                disappearing with the buy buttons. */}
            <div className="mt-3 max-w-md ps-4">
              <p className="text-[12px] leading-relaxed text-bone/60">
                {lang === "ar"
                  ? "لو عايز نبلغك أول ما نفتح تاني، سيب إيميلك أو رقم واتساب."
                  : "Leave your email or WhatsApp number and we'll tell you the moment we open again."}
              </p>
              <WaitlistForm />
            </div>
          </div>
        )}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-24 text-center">
            <p className="display text-[26px] text-bone/70">{t("shop.empty")}</p>
            <button
              onClick={() => {
                setGender("all");
                setCategory("all");
                setColour(null);
              }}
              className="btn btn-outline mt-7"
            >
              <span>{t("shop.clear")}</span>
            </button>
          </div>
        ) : (
          <>
            <h2 className="sr-only">{bi({ en: "Collection", ar: "التشكيلة" })}</h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-2 md:gap-x-6 md:gap-y-16 lg:grid-cols-4">
            {filtered.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
            </div>
          </>
        )}

        {!paused && (
        <div className="mt-20 flex flex-col items-center justify-between gap-6 border-t border-bone/10 pt-10 md:flex-row">
          <div className="max-w-md">
            <p className="text-[13px] leading-relaxed text-bone/70">
              {bi({
                en: "Drop 001 is a small, limited run. If your size sells out, leave your contact and we'll tell you if it's back.",
                ar: "تشكيلة 001 دفعة صغيرة ومحدودة. لو مقاسك خلص، سيب بياناتك وهنقولك أول ما يرجع.",
              })}
            </p>
            <WaitlistForm />
          </div>
          <Link href="/#standard" className="link-line text-bone/70">
            {t("home.cta2")}
          </Link>
        </div>
        )}
      </div>
    </section>
  );
}
