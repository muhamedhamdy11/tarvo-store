"use client";

import Link from "next/link";
import { useState } from "react";
import { useCatalogMeta } from "@/lib/catalog/context";
import { useLang } from "@/lib/i18n";

const SLIDES = [
  {
    src: "/media/hero-lineup.jpg",
    mobile: "/media/hero-lineup-m.jpg",
    en: "TARVO Collection 001 — hoodie, half-zip, crewneck and wide-leg sweatpants",
    ar: "تشكيلة TARVO 001 — هودي ونص سوستة وكرو نك وبنطلون سويت واسع",
  },
  {
    src: "/media/look-hoodie.jpg",
    mobile: "/media/look-hoodie-m.jpg",
    en: "TARVO balanced-fit hoodie in black, grey and cream",
    ar: "هودي TARVO المتوازن القصة بالأسود والرمادي والكريمي",
  },
  {
    src: "/media/look-sweatpants.jpg",
    mobile: "/media/look-sweatpants-m.jpg",
    en: "TARVO wide-leg sweatpants in black, grey and cream",
    ar: "بنطلون سويت واسع من TARVO بالأسود والرمادي والكريمي",
  },
];

export function Hero() {
  const { t, lang } = useLang();
  const { settings } = useCatalogMeta();
  const slides = SLIDES.map((s, i) => {
    const custom = settings?.homeImages?.heroSlides?.[i];
    return custom ? { ...s, src: custom, mobile: custom } : s;
  });
  const [slide, setSlide] = useState(0);

  const move = (dir: number) => {
    setSlide((value) => (value + dir + SLIDES.length) % SLIDES.length);
  };

  const arrows = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => move(-1)}
        aria-label={lang === "ar" ? "السابق" : "Previous look"}
        className="grid h-9 w-9 place-items-center rounded-full border border-paper/30 text-inherit transition hover:border-paper hover:bg-paper hover:text-ink"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 rtl:rotate-180" fill="none">
          <path
            d="M19 12H5m6 6-6-6 6-6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => move(1)}
        aria-label={lang === "ar" ? "التالي" : "Next look"}
        className="grid h-9 w-9 place-items-center rounded-full border border-paper/30 text-inherit transition hover:border-paper hover:bg-paper hover:text-ink"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 rtl:rotate-180" fill="none">
          <path
            d="M5 12h14m-6-6 6 6-6 6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );

  return (
    <section className="relative bg-ink pt-[104px] lg:bg-paper lg:pt-[112px]">
      <div className="relative flex flex-col bg-ink lg:block lg:h-[calc(100svh-112px)] lg:max-h-[790px] lg:min-h-[700px] lg:w-full lg:overflow-hidden">
        {/* Mobile / tablet: headline first, photo grid right underneath */}
        <div className="wrap relative z-10 pb-5 pt-6 text-paper lg:hidden">
          <span
            dir="ltr"
            className="inline-block font-sans text-[15px] font-extrabold leading-none tracking-[-0.04em] text-paper/85"
          >
            TARVO
          </span>

          <p className="mt-3 flex items-center gap-3 text-[9.5px] tracking-[0.24em] text-paper/55 uppercase">
            <span className="h-px w-8 bg-sand/70" />
            {t("home.kicker")}
          </p>

          <h1
            className={
              lang === "ar"
                ? "mt-3 font-kufi text-[clamp(2.35rem,10vw,3.6rem)] font-bold leading-[1.08] text-paper"
                : "mt-3 font-sans text-[clamp(2.4rem,10vw,3.8rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.045em] text-paper"
            }
          >
            <span className="block">
              {t("home.line1")} {t("home.line2")}
              {lang === "ar" && <span className="text-sand">.</span>}
            </span>
            {lang !== "ar" && (
              <span className="block">
                {t("home.line3")}
                <span className="text-sand">.</span>
              </span>
            )}
          </h1>

          <p className="mt-3 max-w-sm text-[12.5px] leading-relaxed text-paper/65 sm:text-[13.5px]">
            {t("home.heroSub")}
          </p>

          <p className="display-italic mt-4 w-fit rotate-[-4deg] whitespace-nowrap text-[1.15rem] leading-[1.4] text-paper/95 sm:text-[1.3rem]">
            {t("home.forHimHer").replace(/\s*\n\s*/g, " ")}
            <span className="mt-3 block h-px w-16 bg-paper/40" />
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/shop"
              className="inline-flex h-11 items-center gap-3 rounded-full bg-sand px-6 text-[11px] font-medium tracking-[0.1em] text-ink uppercase transition hover:bg-paper"
            >
              <span>{t("home.cta")}</span>
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 rtl:rotate-180" fill="none">
                <path
                  d="M5 12h14m-6-6 6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            <Link
              href="/#standard"
              className="py-2 text-[10.5px] tracking-[0.14em] text-paper/60 uppercase underline decoration-paper/25 underline-offset-4 transition hover:text-paper"
            >
              {t("home.cta2")}
            </Link>
          </div>
        </div>

        {/* Media: stacked square art on phones/tablets, full-bleed on desktop */}
        <div className="relative aspect-square w-full overflow-hidden bg-ink lg:absolute lg:inset-0 lg:aspect-auto lg:h-full">
          {slides.map((item, index) => (
            <picture
              key={`${item.src}-${item.mobile}`}
              className="absolute inset-0 block h-full w-full"
            >
              <source media="(min-width: 1024px)" srcSet={item.src} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.mobile}
                alt={lang === "ar" ? item.ar : item.en}
                fetchPriority={index === 0 ? "high" : undefined}
                loading={index === 0 ? "eager" : "lazy"}
                decoding="async"
                className="h-full w-full object-cover object-[50%_50%] transition-opacity duration-700"
                style={{ opacity: index === slide ? 1 : 0 }}
              />
            </picture>
          ))}

          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(180deg,rgba(8,8,10,0.3)_0%,transparent_24%,transparent_58%,rgba(8,8,10,0.78)_100%)] lg:block"
          />

          {/* Desktop overlay */}
          <div className="relative z-10 hidden h-full flex-col text-paper lg:flex">
            {/* Local scrim behind the headline block only — the garments stay untouched */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-[60%] bg-[radial-gradient(118%_108%_at_88%_-10%,rgba(8,8,10,0.94)_0%,rgba(8,8,10,0.72)_34%,rgba(8,8,10,0.34)_58%,transparent_78%)]"
            />
            <div className="wrap relative flex flex-1 items-start pt-3 xl:pt-7">
              <div className="max-w-[660px]">
                <span
                  dir="ltr"
                  className="inline-block font-sans text-[15px] font-extrabold leading-none tracking-[-0.04em] text-paper/85"
                >
                  TARVO
                </span>

                <p className="mt-3 flex items-center gap-3 text-[9.5px] tracking-[0.24em] text-paper/55 uppercase xl:mt-4">
                  <span className="h-px w-8 bg-sand/70" />
                  {t("home.kicker")}
                </p>

                <h1
                  className={`${
                    lang === "ar"
                      ? "mt-3 font-kufi text-[clamp(2.7rem,6.6vw,5.2rem)] xl:mt-4 font-bold leading-[1.08] text-paper"
                      : "mt-3 font-sans text-[clamp(2.9rem,7vw,5.8rem)] xl:mt-4 font-extrabold uppercase leading-[0.88] tracking-[-0.045em] text-paper"
                  } [text-shadow:0_2px_26px_rgba(0,0,0,0.98),0_1px_3px_rgba(0,0,0,0.98)]`}
                >
                  <span className="block">
                    {t("home.line1")} {t("home.line2")}
                    {lang === "ar" && <span className="text-sand">.</span>}
                  </span>
                  {lang !== "ar" && (
                    <span className="block">
                      {t("home.line3")}
                      <span className="text-sand">.</span>
                    </span>
                  )}
                </h1>

                <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-paper/90 [text-shadow:0_1px_18px_rgba(0,0,0,1),0_1px_2px_rgba(0,0,0,0.9)] md:text-[15px] xl:mt-5">
                  {t("home.heroSub")}
                </p>

              </div>
            </div>

            <div className="wrap flex items-center justify-between gap-6 pb-24 xl:pb-28">
              <div className="flex items-center gap-4 text-paper">
                <span dir="ltr" className="num text-[11px] tabular-nums tracking-[0.12em] text-paper/70">
                  0{slide + 1} <span className="text-paper/60">/ 0{SLIDES.length}</span>
                </span>
                <span className="hidden h-px w-12 bg-paper/25 sm:block" />
                {arrows}
              </div>

              <div className="relative me-[240px] flex flex-col items-start gap-3 xl:me-[260px]">
                {/* Local scrim behind the bottom line and the CTA only */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute -inset-x-16 -inset-y-9 bg-[radial-gradient(70%_84%_at_46%_54%,rgba(8,8,10,0.9)_0%,rgba(8,8,10,0.6)_48%,transparent_82%)]"
                />
                <p className="display-italic relative w-fit rotate-[-4deg] whitespace-nowrap text-[clamp(1.05rem,1.4vw,1.4rem)] leading-[1.4] text-paper/95 [text-shadow:0_1px_18px_rgba(0,0,0,1),0_1px_2px_rgba(0,0,0,0.9)]">
                  {t("home.forHimHer").replace(/\s*\n\s*/g, " ")}
                  <span className="mt-2 block h-px w-16 bg-paper/40" />
                </p>
                <div className="relative flex flex-wrap items-center gap-x-7 gap-y-3">
                <Link
                  href="/shop"
                  className="inline-flex h-[48px] items-center gap-3 rounded-full bg-sand px-7 text-[11px] font-medium tracking-[0.1em] text-ink uppercase transition hover:bg-paper"
                  data-cursor={t("common.view")}
                >
                  <span>{t("home.cta")}</span>
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 rtl:rotate-180" fill="none">
                    <path
                      d="M5 12h14m-6-6 6 6-6 6"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Link>
                <Link
                  href="/#standard"
                  className="inline-block py-2 text-[10.5px] tracking-[0.14em] text-paper/60 uppercase underline decoration-paper/25 underline-offset-4 transition hover:text-paper"
                >
                  {t("home.cta2")}
                </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile / tablet controls — centred between the floating docks */}
        <div className="wrap flex items-center justify-center gap-5 bg-ink py-3.5 text-paper lg:hidden">
          <span dir="ltr" className="num text-[11px] tabular-nums tracking-[0.12em] text-paper/70">
            0{slide + 1} <span className="text-paper/60">/ 0{SLIDES.length}</span>
          </span>
          {arrows}
        </div>
      </div>
    </section>
  );
}
