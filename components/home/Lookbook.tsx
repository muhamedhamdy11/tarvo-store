"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { LOOKBOOK } from "@/lib/data";
import { useLang } from "@/lib/i18n";
import { RotatingSeal } from "../Seal";

function Panel({
  index,
  panelKey,
}: {
  index: number;
  panelKey: string;
}) {
  const { t, bi, dir } = useLang();
  const item = LOOKBOOK[index];

  return (
    <article
      className="group relative h-full w-full overflow-hidden rounded-[3px]"
      key={panelKey}
    >
      <Image
        src={item.image}
        alt={`${bi(item.kicker)} — ${bi(item.title).replace(/\n/g, " ")}`}
        fill
        sizes="(max-width: 768px) 100vw, 64vw"
        className="object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08080a] via-[#08080a]/55 to-[#08080a]/5" />
      <div className="pointer-events-none absolute inset-0 bg-[#08080a]/10" />
      <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-bone/10" />

      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between p-5 md:p-7">
        <span className="badge text-bone/80">{bi(item.kicker)}</span>
        <span className="text-[9px] tracking-[0.22em] text-bone/50 uppercase">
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
            className="group/link inline-flex shrink-0 items-center gap-3 text-[10px] tracking-[0.18em] text-bone uppercase"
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
  const { t, dir } = useLang();
  const outerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return;

    let raf = 0;
    const update = () => {
      const rect = outer.getBoundingClientRect();
      const total = outer.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, total)));
      const maxX = Math.max(0, track.scrollWidth - window.innerWidth + 32);
      track.style.transform = `translate3d(${-p * maxX}px, 0, 0)`;
      if (barRef.current) barRef.current.style.width = `${8 + p * 92}%`;
      raf = 0;
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="lookbook" className="relative bg-ink">
      {/* Desktop pinned rail */}
      <div
        ref={outerRef}
        className="relative hidden md:block"
        style={{ height: `${(LOOKBOOK.length + 1) * 78}vh` }}
      >
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden pt-[72px]">
          <div className="wrap mb-8 flex items-end justify-between gap-6">
            <div>
              <p className="eyebrow mb-4">{t("home.lookKicker")}</p>
              <h2 className="display text-h3">{t("home.lookTitle")}</h2>
            </div>
            <div className="flex items-center gap-4 pb-2">
              <span className="text-[9px] tracking-[0.18em] text-bone/35 uppercase">
                {t("home.lookHint")}
              </span>
              <span className="relative block h-px w-28 bg-bone/15">
                <span
                  ref={barRef}
                  className="absolute inset-y-0 start-0 bg-sand transition-[width] duration-150"
                  style={{ width: "8%" }}
                />
              </span>
            </div>
          </div>

          <div className="will-change-transform" ref={trackRef}>
            <div dir="ltr" className="flex gap-6 ps-[max(24px,calc((100vw-1480px)/2+64px))] pe-16">
              {LOOKBOOK.map((item, i) => (
                <div
                  key={item.id}
                  className="h-[62vh] max-h-[720px] w-[30vw] min-w-[340px] max-w-[480px] shrink-0"
                >
                  <Panel index={i} panelKey={`0${i + 1}`} />
                </div>
              ))}

              <div className="h-[62vh] max-h-[720px] w-[30vw] min-w-[340px] max-w-[480px] shrink-0">
                <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[3px] bg-paper p-8 text-ink">
                  <div className="techgrid absolute inset-0 opacity-40" />
                  <div className="relative flex items-center justify-between">
                    <span className="text-[9px] tracking-[0.2em] text-ink/40 uppercase">
                      TARVO — DROP 001
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-ink/40" />
                  </div>
                  <div className="relative">
                    <p className="display text-[clamp(2.4rem,4.6vw,4.4rem)] leading-[0.88]">
                      Six pieces.
                      <br />
                      <span className="italic">One wardrobe.</span>
                    </p>
                    <Link href="/shop" className="btn btn-ink mt-8" data-cursor={t("common.view")}>
                      <span>{t("home.cta")}</span>
                      <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
                        <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </Link>
                  </div>
                  <div className="relative flex items-end justify-between">
                    <span className="text-[9px] tracking-[0.2em] text-ink/40 uppercase">
                      Made in Cairo
                    </span>
                    <span className="num text-[11px] text-ink/40">01 — 06</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile stack */}
      <div className="wrap py-16 md:hidden">
        <p className="eyebrow mb-4">{t("home.lookKicker")}</p>
        <h2 className="display mb-8 text-h3">{t("home.lookTitle")}</h2>
        <div className="flex flex-col gap-4">
          {LOOKBOOK.map((item, i) => (
            <div key={item.id} className="aspect-[4/5] w-full">
              <Panel index={i} panelKey={`0${i + 1}`} />
            </div>
          ))}
        </div>
        <Link href="/shop" className="btn btn-bone mt-8 w-full">
          <span>{t("home.cta")}</span>
        </Link>
      </div>

      <div className="pointer-events-none absolute end-4 top-1/4 hidden opacity-40 lg:block">
        <RotatingSeal className="h-24 w-24 text-bone/50" />
      </div>
      <span className="sr-only">{dir}</span>
    </section>
  );
}
