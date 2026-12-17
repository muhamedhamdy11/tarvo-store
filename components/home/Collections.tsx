"use client";

import Image from "next/image";
import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";

const CARDS = [
  {
    image: "/media/p-overshirt.jpg",
    kicker: "collections.c1k",
    title: "collections.c1t",
    href: "/shop?g=men",
    en: "Sand overshirt folded on warm linen",
    ar: "أوفرشيرت قطن بيج مطوي على كتان دافئ",
  },
  {
    image: "/media/p-coat.jpg",
    kicker: "collections.c2k",
    title: "collections.c2t",
    href: "/shop?g=women",
    en: "Camel wool coat on a hanger",
    ar: "معطف صوف بني فاتح على شماعة",
  },
  {
    image: "/media/p-knit.jpg",
    kicker: "collections.c3k",
    title: "collections.c3t",
    href: "/shop?c=tops",
    en: "Cream ribbed merino knit folded on linen",
    ar: "تريكو ميرينو كريمي مطوي على كتان",
  },
  {
    image: "/media/p-tote.jpg",
    kicker: "collections.c4k",
    title: "collections.c4t",
    href: "/shop?c=accessories",
    en: "Natural canvas tote with leather handles",
    ar: "شنطة كانفاس طبيعية بمقابض جلد",
  },
];

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-3.5 w-3.5 rtl:rotate-180"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 12h14m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Collections() {
  const { t, lang } = useLang();
  const { settings } = useCatalogMeta();
  const cards = CARDS.map((card, i) => {
    const custom = settings?.homeImages?.collections?.[i];
    return custom ? { ...card, image: custom } : card;
  });

  return (
    <section id="collections" className="bg-paper pb-16 pt-10 text-ink md:pb-24 md:pt-14">
      <div className="wrap">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-sans text-[clamp(1.75rem,3vw,2.6rem)] font-bold leading-none tracking-[-0.035em]">
              {t("collections.title")}
            </h2>
            <p className="mt-2 text-[12.5px] text-ink/65">{t("collections.copy")}</p>
          </div>
          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 py-2 text-[10px] font-medium tracking-[0.14em] text-ink/70 uppercase underline decoration-ink/15 underline-offset-4 transition hover:text-ink"
          >
            {t("collections.all")}
            <span className="transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
              <Arrow />
            </span>
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-[repeat(4,minmax(0,1fr))_0.86fr]">
          {cards.map((card, index) => (
            <Link
              key={card.title}
              href={card.href}
              className="group relative aspect-[4/3] overflow-hidden rounded-[6px] bg-ink xl:aspect-[7/5]"
              data-cursor={t("common.view")}
            >
              <Image
                src={card.image}
                alt={lang === "ar" ? card.ar : card.en}
                fill
                sizes="(max-width: 1279px) 50vw, 20vw"
                className="object-cover transition-transform duration-[1.1s] ease-out group-hover:scale-[1.05]"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/25 to-ink/10"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 text-paper md:p-5">
                <p className="text-[8px] tracking-[0.18em] text-paper/55 uppercase">
                  {t(card.kicker as Parameters<typeof t>[0])}
                </p>
                <h3 className="mt-1.5 max-w-[16ch] font-sans text-[16px] font-bold leading-[1.05] tracking-[-0.02em] md:text-[20px]">
                  {t(card.title as Parameters<typeof t>[0])}
                </h3>
                <span className="mt-3 inline-flex items-center gap-2 border-b border-paper/30 pb-1 text-[9px] tracking-[0.12em] text-paper/75 uppercase transition group-hover:border-sand group-hover:text-sand">
                  {t("collections.shop")}
                  <Arrow />
                </span>
              </div>
              <span className="num absolute bottom-4 end-4 text-[10px] tabular-nums tracking-[0.1em] text-paper/45 md:bottom-5 md:end-5">
                0{index + 1}
              </span>
            </Link>
          ))}

          <div className="relative col-span-2 flex aspect-[2/1] flex-col justify-between overflow-hidden rounded-[6px] bg-[#0b0b0d] p-6 text-paper xl:col-span-1 xl:aspect-[7/5]">
            <div
              aria-hidden
              className="pointer-events-none absolute -end-16 -top-16 h-56 w-56 rounded-full bg-sand/20 blur-[70px]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#efe9de_1px,transparent_1px),linear-gradient(to_bottom,#efe9de_1px,transparent_1px)] [background-size:34px_34px]"
            />
            <div className="relative">
              <span className="grid h-11 w-11 place-items-center rounded-full border border-sand/35 text-sand">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                  <path
                    d="M4 17 7 8l5 4 5-4 3 9-8-2-8 2Z"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                  <path d="M4 20h16" stroke="currentColor" strokeWidth="1.1" />
                </svg>
              </span>
            </div>

            <div className="relative">
              <h3 className="font-sans text-[clamp(1.3rem,2vw,1.75rem)] font-bold leading-[1.04] tracking-[-0.025em]">
                {t("collections.premiumTitle")}
              </h3>
              <p className="mt-2.5 max-w-[28ch] text-[11px] leading-relaxed text-paper/50">
                {t("collections.premiumCopy")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
