"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta, useCatalog } from "@/lib/catalog/context";
import { BRAND } from "@/lib/data";
import { maxZoneRate, minZoneRate } from "@/lib/shipping";
import { Mark } from "../Logo";
import { RotatingSeal } from "../Seal";

const PILLARS = [
  { n: "01", key: "home.pillar1", copy: "home.pillar1c" },
  { n: "02", key: "home.pillar2", copy: "home.pillar2c" },
  { n: "03", key: "home.pillar3", copy: "home.pillar3c" },
] as const;


export function Standard() {
  const { t, bi, lang } = useLang();
  const { settings } = useCatalogMeta();
  const products = useCatalog();
  const materials = settings?.materials;
  const shippingFrom = minZoneRate(settings);
  const shippingTo = maxZoneRate(settings);
  const arDigits = (s: string) =>
    lang === "ar" ? s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : s;

  return (
    <section id="standard" className="section section-bone relative overflow-hidden">
      <div className="wrap">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-5" data-reveal>{t("home.standardKicker")}</p>
            <h2 className="display whitespace-pre-line text-h2" data-reveal style={{ "--d": "80ms" } as React.CSSProperties}>
              {t("home.standardTitle")}
            </h2>
            <p className="lead mt-7" data-reveal style={{ "--d": "160ms" } as React.CSSProperties}>
              {t("home.standardCopy")}
            </p>

            <div className="mt-10 grid grid-cols-3 gap-4 border-y border-ink/15 py-6" data-reveal style={{ "--d": "220ms" } as React.CSSProperties}>
              <div>
                <div className="num text-[clamp(1.7rem,3vw,2.4rem)] leading-none">
                  {arDigits(String(products.length).padStart(2, "0"))}
                </div>
                <div className="mt-2 text-[9px] tracking-[0.16em] text-ink/70 uppercase">
                  {t("home.pieces")}
                </div>
              </div>
              <div>
                <div className="num text-[clamp(1.7rem,3vw,2.4rem)] leading-none">{arDigits("14")}</div>
                <div className="mt-2 text-[9px] tracking-[0.16em] text-ink/70 uppercase">
                  {lang === "ar" ? "يوم استبدال" : "day exchanges"}
                </div>
              </div>
              <div>
                <div className="num text-[clamp(1.7rem,3vw,2.4rem)] leading-none">{arDigits("1–3")}</div>
                <div className="mt-2 text-[9px] tracking-[0.16em] text-ink/70 uppercase">
                  {lang === "ar" ? "أيام توصيل · القاهرة والجيزة" : "day delivery · Cairo & Giza"}
                </div>
              </div>
            </div>
            <p className="mt-2 text-[10px] tracking-[0.06em] text-ink/60">
              {lang === "ar"
                ? `باقي محافظات مصر ٣–٥ أيام عمل — والشحن من ${arDigits(String(shippingFrom))} لـ ${arDigits(String(shippingTo))} ج.م حسب المحافظة.`
                : `3–5 working days elsewhere in Egypt — shipping ${shippingFrom}–${shippingTo} EGP by governorate.`}
            </p>

            <Link href="/shop" className="btn btn-ink mt-8" data-reveal>
              <span>{t("home.cta")}</span>
              <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
                <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>

          <div className="lg:col-span-7" data-reveal="right" style={{ "--d": "120ms" } as React.CSSProperties}>
            <div className="relative overflow-hidden rounded-[3px] bg-[#ded2be] p-3 md:p-4">
              <div className="techgrid absolute inset-0 opacity-40" />
              <div className="relative grid h-[380px] grid-cols-5 grid-rows-6 gap-2 md:h-[480px]">
                <div className="tone relative col-span-3 row-span-6 overflow-hidden" style={{ "--tone": "#b7b5b0" } as React.CSSProperties}>
                  <Mark className="absolute start-1/2 top-1/2 h-[55%] w-[55%] -translate-x-1/2 -translate-y-1/2 text-ink/15 rtl:translate-x-1/2" strokeWidth={1} hole={false} />
                  <span className="absolute start-4 top-4 text-[9.5px] tracking-[0.2em] text-ink/65 uppercase">
                    {lang === "ar" ? "دراسة الخامة" : "Material study"}
                  </span>
                  <span className="absolute bottom-4 start-4 text-[9.5px] tracking-[0.18em] text-ink/65 uppercase">
                    {lang === "ar" ? "٠١ / فليس غني بالقطن" : "01 / Cotton-rich fleece"}
                  </span>
                  <div className="absolute end-4 top-4 h-24 w-px bg-ink/20" />
                </div>
                <div className="tone col-span-2 row-span-3 relative overflow-hidden" style={{ "--tone": "#e8e1d3" } as React.CSSProperties}>
                  <span className="absolute start-3 top-3 text-[9px] tracking-[0.18em] text-ink/65 uppercase">
                    {lang === "ar" ? "ملمس ناعم" : "Soft hand-feel"}
                  </span>
                  <div className="absolute inset-x-3 bottom-3 flex gap-1">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <span key={i} className="h-px flex-1 bg-ink/20" />
                    ))}
                  </div>
                </div>
                <div className="tone col-span-2 row-span-3 relative overflow-hidden" style={{ "--tone": "#2b2a28" } as React.CSSProperties}>
                  <span className="absolute start-3 top-3 text-[9px] tracking-[0.18em] text-bone/55 uppercase">
                    {lang === "ar" ? "ريـب" : "Rib"}
                  </span>
                  <RotatingSeal className="absolute -bottom-6 -end-6 h-24 w-24 text-bone/65" />
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[9.5px] tracking-[0.2em] text-ink/65 uppercase">
              <span>{lang === "ar" ? "TARVO — المعيار" : "TARVO — The standard"}</span>
              <span>{lang === "ar" ? "مصر" : "Egypt"}</span>
            </div>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-0 border-t border-ink/15 md:grid-cols-3 md:gap-8">
          {PILLARS.map((p, i) => (
            <div
              key={p.n}
              className="border-b border-ink/15 py-7 md:border-b-0 md:py-8"
              data-reveal
              style={{ "--d": `${i * 90}ms` } as React.CSSProperties}
            >
              <div className="flex items-baseline gap-3">
                <span className="num text-[11px] text-ink/60">{arDigits(p.n)}</span>
                <h3 className="display text-[22px]">{t(p.key)}</h3>
              </div>
              <p className="mt-2.5 max-w-xs text-[12.5px] leading-relaxed text-ink/65">
                {t(p.copy)}
              </p>
            </div>
          ))}
        </div>

        {materials && materials.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-5 border-t border-ink/15 pt-6">
            <span className="text-[9.5px] tracking-[0.22em] text-ink/65 uppercase">
              {lang === "ar" ? "فهرس الخامات" : "Material index"}
            </span>
            {materials.map((m) => (
              <div key={m.name.en + m.spec} className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full ring-1 ring-ink/20 ring-offset-2 ring-offset-paper"
                  style={{ background: m.hex }}
                />
                <span className="text-[10.5px] text-ink/65">{bi(m.name)}</span>
                <span className="num text-[9px] text-ink/60">{m.spec}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
