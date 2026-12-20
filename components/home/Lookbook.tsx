"use client";

import Link from "next/link";
import Image from "next/image";
import { LOOKBOOK } from "@/lib/data";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";

function Panel({
  index,
  panelKey,
}: {
  index: number;
  panelKey: string;
}) {
  const { t, bi, dir } = useLang();
  const { settings } = useCatalogMeta();
  const lookOverride = settings?.homeImages?.lookbook?.[index];
  const item = lookOverride ? { ...LOOKBOOK[index], image: lookOverride } : LOOKBOOK[index];

  return (
    <article
      className="group relative h-full w-full overflow-hidden rounded-[3px]"
      key={panelKey}
    >
      <Image
        src={item.image}
        alt={`${bi(item.kicker)} — ${bi(item.title).replace(/\n/g, " ")}`}
        fill
        sizes="(max-width: 768px) 100vw, 33vw"
        className="object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08080a] via-[#08080a]/55 to-[#08080a]/5" />
      <div className="pointer-events-none absolute inset-0 bg-[#08080a]/10" />
      <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-bone/10" />

      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between p-5 md:p-7">
        <span className="badge text-bone/80">{bi(item.kicker)}</span>
        <span className="text-[9px] tracking-[0.22em] text-bone/70 uppercase">
          {panelKey.toUpperCase()} — TARVO
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 p-6 md:p-9" dir={dir}>
        <h3 className="display whitespace-pre-line text-[clamp(1.9rem,3.4vw,3.4rem)] text-bone">
          {bi(item.title)}
        </h3>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
          <p className="max-w-md text-[12.5px] leading-relaxed text-bone/60">
            {bi(item.copy)}
          </p>
          <Link
            href={item.href}
            className="group/link inline-flex shrink-0 items-center gap-3 py-2 text-[10px] tracking-[0.18em] text-bone uppercase"
          >
            {t("common.view")}
            <span className="grid h-9 w-9 place-items-center rounded-full border border-bone/25 transition group-hover/link:bg-bone group-hover/link:text-ink">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 rtl:rotate-180" fill="none">
                <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function Lookbook() {
  const { t } = useLang();

  return (
    <section id="lookbook" className="relative bg-ink">
      <div className="wrap py-20 md:py-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-4">{t("home.lookKicker")}</p>
            <h2 className="display text-h3">{t("home.lookTitle")}</h2>
          </div>
          <p className="pb-2 text-[10px] tracking-[0.18em] text-bone/60 uppercase">
            {t("home.lookHint")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {LOOKBOOK.map((item, i) => (
            <div key={item.id} className="aspect-[4/5] w-full md:aspect-[3/4]">
              <Panel index={i} panelKey={`0${i + 1}`} />
            </div>
          ))}
        </div>

        <div className="relative mt-5 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[3px] bg-paper p-8 text-ink sm:flex-row sm:items-center md:p-10">
          <div className="techgrid absolute inset-0 opacity-40" />
          <p className="display relative text-[clamp(1.8rem,3.4vw,3rem)] leading-[0.95]">
            {t("home.editTitle").split("\n")[0]}{" "}
            <span className="italic">{t("home.editTitle").split("\n")[1]}</span>
          </p>
          <Link href="/shop" className="btn btn-ink relative shrink-0">
            <span>{t("home.cta")}</span>
            <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
              <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
