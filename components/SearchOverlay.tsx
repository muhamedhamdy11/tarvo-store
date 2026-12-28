"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "@/lib/catalog/context";
import { useLang } from "@/lib/i18n";
import { formatEGP } from "@/lib/format";
import { matchesSearch } from "@/lib/search";
import { ProductVisual } from "./ProductVisual";

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function SearchOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t, bi, lang } = useLang();
  const products = useCatalog();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && rootRef.current) {
        const focusable = Array.from(
          rootRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const query = q.trim();
    if (!query) return [];
    return products.filter((p) => {
      const hay = [
        p.name.en,
        p.name.ar,
        "TARVO",
        "تارفو",
        "هودي",
        "half-zip",
        "نص سوستة",
        "نص زيب",
        "crew neck",
        "كرو نك",
        "sweatpants",
        "سويت بانتس",
        "بنطلون واسع",
        "بنطلون السويت",
        p.subtitle.en,
        p.subtitle.ar,
        p.category,
        p.gender,
        p.story.en,
        p.story.ar,
        ...p.colors.flatMap((c) => [c.name.en, c.name.ar]),
      ].join(" ");
      return matchesSearch(hay, query);
    }).slice(0, 6);
  }, [q, products]);

  const suggestions = [
    { en: "Hoodie", ar: "هودي" },
    { en: "Half-Zip", ar: "سويتشيرت نص سوستة" },
    { en: "Crew Neck", ar: "سويتشيرت كرو نك" },
    { en: "Sweatpants", ar: "سويت بانتس" },
    { en: "Fleece", ar: "فليس" },
  ];

  return (
    <div
      ref={rootRef}
      inert={!open}
      aria-hidden={!open}
      className={`fixed inset-0 z-[240] transition-[opacity,visibility] duration-500 ${
        open ? "visible opacity-100" : "invisible opacity-0"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t("search.title")}
    >
      <div className="absolute inset-0 bg-ink/88 backdrop-blur-2xl" onClick={onClose} />
      <div className="relative flex h-full flex-col">
        <div className="wrap flex h-[76px] shrink-0 items-center justify-between">
          <span className="eyebrow">
            <span className="dot-live" />
            {t("search.title")}
          </span>
          <button
            onClick={onClose}
            className="group flex items-center gap-2 text-[10px] tracking-[0.18em] text-bone/60 uppercase transition hover:text-bone"
            aria-label={t("common.close")}
          >
            {t("common.close")}
            <span className="grid h-8 w-8 place-items-center rounded-full border border-bone/20 transition group-hover:rotate-90 group-hover:border-bone/60">
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </span>
          </button>
        </div>

        <div className="wrap w-full flex-1 overflow-y-auto pb-16">
          <div className="mx-auto max-w-3xl">
            <div className="mt-10 flex items-center gap-4 border-b border-bone/20 pb-5 md:mt-20">
              <SearchIcon className="h-6 w-6 shrink-0 text-sand md:h-8 md:w-8" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("search.placeholder")}
                className="w-full bg-transparent text-[clamp(1.5rem,4vw,2.6rem)] font-light text-bone placeholder:text-bone/50 focus:outline-none"
                aria-label={t("search.title")}
              />
              <kbd className="hidden shrink-0 rounded border border-bone/20 px-2 py-1 text-[9px] tracking-[0.2em] text-bone/65 uppercase md:block">
                Esc
              </kbd>
            </div>

            {q.trim() === "" ? (
              <div className="mt-8">
                <p className="tiny mb-4">{t("search.suggest")}</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s.en}
                      onClick={() => setQ(bi(s))}
                      className="rounded-full border border-bone/15 px-4 py-2 text-[11px] tracking-[0.04em] text-bone/70 transition hover:border-sand hover:text-bone"
                    >
                      {bi(s)}
                    </button>
                  ))}
                </div>
                <p className="mt-10 text-[10px] tracking-[0.18em] text-bone/55 uppercase">
                  {t("search.hint")}
                </p>
              </div>
            ) : results.length === 0 ? (
              <p className="mt-10 text-bone/70">{t("search.none")}</p>
            ) : (
              <ul className="mt-4">
                {results.map((p, i) => (
                  <li key={p.id} className="border-b border-bone/10">
                    <Link
                      href={`/product/${p.slug}`}
                      onClick={onClose}
                      className="group flex items-center gap-4 py-4 transition-colors hover:bg-bone/[0.03] md:gap-6"
                    >
                      <div className="h-[68px] w-[54px] shrink-0 overflow-hidden rounded-[2px] md:h-[82px] md:w-[66px]">
                        <ProductVisual product={p} showMeta={false} className="h-full w-full" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-4">
                          <h4 className="display truncate text-[18px] md:text-[22px]">
                            {bi(p.name)}
                          </h4>
                          <span className="num shrink-0 text-[12px] tabular-nums text-bone/60">
                            {formatEGP(p.price, lang)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10.5px] tracking-[0.14em] text-bone/60 uppercase">
                          {bi(p.subtitle)} · {p.drop}
                        </p>
                      </div>
                      <span className="shrink-0 text-bone/55 transition group-hover:translate-x-1 group-hover:text-sand rtl:group-hover:-translate-x-1">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                          <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
