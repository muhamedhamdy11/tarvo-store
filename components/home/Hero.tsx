"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCatalogMeta } from "@/lib/catalog/context";
import { useLang } from "@/lib/i18n";

const SLIDES = [
  {
    src: "/media/p-tee.jpg",
    en: "Everyday heavy tee in warm studio light",
    ar: "التيشيرت اليومي الثقيل في ضوء استوديو دافئ",
    position: "50% 58%",
  },
  {
    src: "/media/hero-editorial.jpg",
    en: "Overshirt silhouette in warm afternoon light",
    ar: "أوفرشيرت في ضوء العصر",
    position: "50% 12%",
  },
  {
    src: "/media/material.jpg",
    en: "Sand cotton twill fabric texture in warm light",
    ar: "ملمس قماش قطن بيج في ضوء دافئ",
    position: "50% 50%",
  },
];

export function Hero() {
  const { t, lang } = useLang();
  const { settings } = useCatalogMeta();
  const slides = SLIDES.map((s, i) => {
    const custom = settings?.homeImages?.heroSlides?.[i];
    return custom ? { ...s, src: custom } : s;
  });
  const [slide, setSlide] = useState(0);

  const move = (dir: number) => {
    setSlide((value) => (value + dir + SLIDES.length) % SLIDES.length);
  };

  return (
    <section className="relative bg-paper pt-[104px] md:pt-[112px]">
      <div className="relative h-[calc(100svh-104px)] min-h-[560px] max-h-[790px] w-full overflow-hidden bg-ink md:h-[calc(100svh-112px)]">
        {slides.map((item, index) => (
          <Image
            key={item.src}
            src={item.src}
            alt={lang === "ar" ? item.ar : item.en}
            fill
            priority={index === 0}
            sizes="100vw"
            className="object-cover transition-opacity duration-700"
            style={{
              objectPosition: item.position,
              opacity: index === slide ? 1 : 0,
            }}
          />
        ))}

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(8,8,10,0.92)_0%,rgba(8,8,10,0.72)_34%,rgba(8,8,10,0.2)_66%,rgba(8,8,10,0.04)_100%)] rtl:bg-[linear-gradient(270deg,rgba(8,8,10,0.92)_0%,rgba(8,8,10,0.72)_34%,rgba(8,8,10,0.2)_66%,rgba(8,8,10,0.04)_100%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,10,0.3)_0%,transparent_24%,transparent_58%,rgba(8,8,10,0.78)_100%)]"
        />

        <div className="relative z-10 flex h-full flex-col">
          <div className="wrap flex flex-1 items-center py-12 md:py-16">
            <div className="max-w-[660px]">
              <span
                dir="ltr"
                className="inline-block font-sans text-[15px] font-extrabold leading-none tracking-[-0.04em] text-paper/85"
              >
                TARVO
              </span>

              <p className="mt-4 flex items-center gap-3 text-[9.5px] tracking-[0.24em] text-paper/55 uppercase">
                <span className="h-px w-8 bg-sand/70" />
                {t("home.kicker")}
              </p>

              <h1
                className={
                  lang === "ar"
                    ? "mt-4 font-kufi text-[clamp(2.7rem,6.6vw,5.2rem)] font-bold leading-[1.08] text-paper"
                    : "mt-4 font-sans text-[clamp(2.9rem,7vw,5.8rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.045em] text-paper"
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

              <p className="mt-5 max-w-sm text-[13.5px] leading-relaxed text-paper/65 md:text-[15px]">
                {t("home.heroSub")}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
                <Link
                  href="/shop"
                  className="inline-flex h-[48px] items-center gap-3 rounded-full bg-sand px-7 text-[11px] font-medium tracking-[0.1em] text-ink uppercase transition hover:bg-paper"
                  data-cursor={t("common.view")}
                >
                  <span>{t("home.cta")}</span>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 rtl:rotate-180"
                    fill="none"
                  >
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
                  className="hidden py-2 text-[10.5px] tracking-[0.14em] text-paper/60 uppercase underline decoration-paper/25 underline-offset-4 transition hover:text-paper sm:inline-block"
                >
                  {t("home.cta2")}
                </Link>
              </div>
            </div>
          </div>

          <p className="display-italic pointer-events-none absolute end-[7%] top-[40%] hidden max-w-[9ch] rotate-[-4deg] whitespace-pre-line text-[clamp(1.7rem,2.6vw,2.5rem)] leading-[1.06] text-paper [text-shadow:0_1px_16px_rgba(8,8,10,0.85)] md:block">
            {t("home.forHimHer")}
            <span className="mt-3 block h-px w-16 bg-paper/40" />
          </p>

          <div className="wrap flex items-end justify-between gap-6 pb-32 md:pb-28">
            <div className="flex items-center gap-4 text-paper">
              <span dir="ltr" className="num text-[11px] tabular-nums tracking-[0.12em] text-paper/70">
                0{slide + 1}{" "}
                <span className="text-paper/30">/ 0{SLIDES.length}</span>
              </span>
              <span className="hidden h-px w-12 bg-paper/25 sm:block" />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => move(-1)}
                  aria-label={lang === "ar" ? "السابق" : "Previous look"}
                  className="grid h-9 w-9 place-items-center rounded-full border border-paper/30 transition hover:border-paper hover:bg-paper hover:text-ink"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 rtl:rotate-180"
                    fill="none"
                  >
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
                  className="grid h-9 w-9 place-items-center rounded-full border border-paper/30 transition hover:border-paper hover:bg-paper hover:text-ink"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 rtl:rotate-180"
                    fill="none"
                  >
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
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
