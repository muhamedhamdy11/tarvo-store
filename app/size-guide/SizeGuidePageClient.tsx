"use client";

import { useState } from "react";
import { resolveSocialLinks, SIZES_GUIDE, type StoreSettings } from "@/lib/data";
import { cx } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";
import { FitFinder, type FitKind } from "@/components/product/FitFinder";

function chartRows(settings: StoreSettings | null | undefined, kind: FitKind) {
  return (settings?.sizeGuide?.[kind] ?? SIZES_GUIDE[kind]) as Array<Record<string, string>>;
}

function GuideTable({ kind, highlight }: { kind: FitKind; highlight: string | null }) {
  const { t } = useLang();
  const { settings } = useCatalogMeta();
  const rows = chartRows(settings, kind);
  const secondary = kind === "tops" ? "chest" : "waist";
  const tertiary = kind === "tops" ? "length" : "inseam";
  const showHip =
    kind === "bottoms" && rows.some((r) => (r.hip ?? "").trim() !== "");

  return (
    <div>
      <h2 className="display text-[20px]">
        {kind === "tops"
          ? t("fit.tabTop")
          : t("fit.tabBottom")}
      </h2>
      <div className="mt-4 w-full max-w-full overflow-x-auto">
        <table className="w-full border-collapse text-start">
          <thead>
            <tr className="border-b border-bone/15">
              <th className="py-3 pe-4 text-start text-[10.5px] tracking-[0.06em] text-bone/65 uppercase">
                {t("common.size")}
              </th>
              <th className="py-3 pe-4 text-start text-[10.5px] tracking-[0.06em] text-bone/65 uppercase">
                {t(`size.${secondary}` as "size.chest")}
              </th>
              {showHip && (
                <th className="py-3 pe-4 text-start text-[10.5px] tracking-[0.06em] text-bone/65 uppercase">
                  {t("size.hip")}
                </th>
              )}
              <th className="py-3 pe-4 text-start text-[10.5px] tracking-[0.06em] text-bone/65 uppercase">
                {t(`size.${tertiary}` as "size.length")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.size}
                className={cx(
                  "border-b border-bone/8 transition-colors",
                  highlight === row.size && "bg-sand/10"
                )}
              >
                <td className="num py-3 pe-4 text-[13px] text-bone">
                  {row.size}
                  {highlight === row.size && (
                    <span className="ms-2 rounded-full border border-sand/50 px-2 py-0.5 text-[8.5px] tracking-[0.08em] text-sand">
                      {t("fit.suggested")}
                    </span>
                  )}
                </td>
                <td className="num py-3 pe-4 text-[12px] tabular-nums text-bone/65">
                  <span dir="ltr" className="inline-block">{row[secondary]}</span>
                </td>
                {showHip && (
                  <td className="num py-3 pe-4 text-[12px] tabular-nums text-bone/65">
                    <span dir="ltr" className="inline-block">{row.hip || "—"}</span>
                  </td>
                )}
                <td className="num py-3 pe-4 text-[12px] tabular-nums text-bone/65">
                  <span dir="ltr" className="inline-block">{row[tertiary]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SizeGuidePageClient() {
  const { t, lang } = useLang();
  const { settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);
  const [kind, setKind] = useState<FitKind>("tops");
  const [highlight, setHighlight] = useState<string | null>(null);
  const rows = chartRows(settings, kind);

  return (
    <section className="relative overflow-hidden pb-24 pt-[120px] md:pt-[136px]">
      <div className="wrap relative max-w-3xl">
        <p className="eyebrow mb-2">
          TARVO — {lang === "ar" ? "المقاسات" : "Sizing"}
        </p>
        <h1 className="display text-[clamp(1.8rem,4vw,2.6rem)]">{t("size.title")}</h1>
        <p className="lead mt-4 max-w-xl">{t("size.copy")}</p>

        <div className="mt-10">
          <div className="mb-3 inline-flex rounded-full border border-bone/15 p-1">
            {(
              [
                ["tops", t("fit.tabTop")],
                ["bottoms", t("fit.tabBottom")],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={kind === key}
                onClick={() => {
                  setKind(key);
                  setHighlight(null);
                }}
                className={cx(
                  "rounded-full px-3.5 py-1.5 text-[10px] tracking-[0.06em] transition",
                  kind === key ? "bg-bone text-ink" : "text-bone/60 hover:text-bone"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <FitFinder key={kind} kind={kind} rows={rows} onResult={setHighlight} />
        </div>

        <div className="mt-12 grid gap-12">
          <GuideTable kind="tops" highlight={kind === "tops" ? highlight : null} />
          <GuideTable kind="bottoms" highlight={kind === "bottoms" ? highlight : null} />
        </div>

        <div className="mt-10 flex flex-wrap items-start justify-between gap-6 border-t border-bone/10 pt-6">
          <p className="max-w-md text-[11px] leading-relaxed text-bone/70">{t("size.note")}</p>
          <a
            href={socialLinks.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="link-line shrink-0 text-bone/70"
          >
            {t("footer.whatsapp")}
          </a>
        </div>
      </div>
    </section>
  );
}
