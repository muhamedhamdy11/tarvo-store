"use client";

import { useState } from "react";
import { resolveSocialLinks } from "@/lib/data";
import { cx } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";
import { FitFinder, type FitKind } from "@/components/product/FitFinder";
import { SizeChartTable, chartRows } from "@/components/product/SizeChartTable";

export function SizeGuidePageClient() {
  const { t, lang } = useLang();
  const { settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);
  const [kind, setKind] = useState<FitKind>("tops");
  // Each tab keeps its own result, and both assistants stay mounted so
  // switching tabs no longer drops the step or the answer.
  const [highlights, setHighlights] = useState<Record<FitKind, string | null>>({
    tops: null,
    bottoms: null,
  });
  const highlight = highlights[kind];

  return (
    <section className="relative overflow-hidden pb-24 pt-[120px] md:pt-[136px]">
      <div className="wrap relative max-w-3xl">
        <p className="eyebrow mb-2">
          TARVO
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
                onClick={() => setKind(key)}
                className={cx(
                  "rounded-full px-3.5 py-1.5 text-[10px] tracking-[0.06em] transition",
                  kind === key ? "bg-bone text-ink" : "text-bone/60 hover:text-bone"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div hidden={kind !== "tops"}>
            <FitFinder
              kind="tops"
              rows={chartRows(settings, "tops")}
              onResult={(value) => setHighlights((h) => ({ ...h, tops: value }))}
            />
          </div>
          <div hidden={kind !== "bottoms"}>
            <FitFinder
              kind="bottoms"
              rows={chartRows(settings, "bottoms")}
              onResult={(value) => setHighlights((h) => ({ ...h, bottoms: value }))}
            />
          </div>
        </div>

        <div className="mt-12 grid gap-12">
          <SizeChartTable kind="tops" highlight={kind === "tops" ? highlight : null} />
          <SizeChartTable kind="bottoms" highlight={kind === "bottoms" ? highlight : null} />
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
