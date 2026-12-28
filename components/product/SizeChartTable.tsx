"use client";

import { SIZES_GUIDE, type StoreSettings } from "@/lib/data";
import { cx } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";

export type ChartKind = "tops" | "bottoms";

/**
 * The one size chart used by both /size-guide and the product page, so the
 * numbers live in a single place (settings.sizeGuide, falling back to
 * SIZES_GUIDE in lib/data).
 */
export function chartRows(
  settings: StoreSettings | null | undefined,
  kind: ChartKind
): Array<Record<string, string>> {
  return (settings?.sizeGuide?.[kind] ?? SIZES_GUIDE[kind]) as Array<
    Record<string, string>
  >;
}

export function SizeChartTable({
  kind,
  highlight = null,
  compact = false,
}: {
  kind: ChartKind;
  highlight?: string | null;
  /** Tighter rows/fonts for the product-page accordion. */
  compact?: boolean;
}) {
  const { t } = useLang();
  const { settings } = useCatalogMeta();
  const rows = chartRows(settings, kind);
  const secondary = kind === "tops" ? "chest" : "waist";
  const tertiary = kind === "tops" ? "length" : "inseam";
  const showHip =
    kind === "bottoms" && rows.some((r) => (r.hip ?? "").trim() !== "");
  const cell = compact ? "py-2 pe-3 text-[11.5px]" : "py-3 pe-4 text-[12px]";
  const head = compact ? "py-2 pe-3" : "py-3 pe-4";

  return (
    <div>
      <h3 className={compact ? "display text-[15px]" : "display text-[20px]"}>
        {kind === "tops" ? t("fit.tabTop") : t("fit.tabBottom")}
      </h3>
      <div className="mt-3 w-full max-w-full overflow-x-auto">
        <table className="w-full border-collapse text-start">
          <thead>
            <tr className="border-b border-bone/15">
              <th
                className={cx(
                  head,
                  "text-start text-[10.5px] tracking-[0.06em] text-bone/65 uppercase"
                )}
              >
                {t("common.size")}
              </th>
              <th
                className={cx(
                  head,
                  "text-start text-[10.5px] tracking-[0.06em] text-bone/65 uppercase"
                )}
              >
                {t(`size.${secondary}` as "size.chest")}
              </th>
              {showHip && (
                <th
                  className={cx(
                    head,
                    "text-start text-[10.5px] tracking-[0.06em] text-bone/65 uppercase"
                  )}
                >
                  {t("size.hip")}
                </th>
              )}
              <th
                className={cx(
                  head,
                  "text-start text-[10.5px] tracking-[0.06em] text-bone/65 uppercase"
                )}
              >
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
                <td className={cx("num", cell, "text-bone")}>
                  {row.size}
                  {highlight === row.size && (
                    <span className="ms-2 rounded-full border border-sand/50 px-2 py-0.5 text-[8.5px] tracking-[0.08em] text-sand">
                      {t("fit.suggested")}
                    </span>
                  )}
                </td>
                <td className={cx("num tabular-nums text-bone/65", cell)}>
                  <span dir="ltr" className="inline-block">
                    {row[secondary]}
                  </span>
                </td>
                {showHip && (
                  <td className={cx("num tabular-nums text-bone/65", cell)}>
                    <span dir="ltr" className="inline-block">
                      {row.hip || "—"}
                    </span>
                  </td>
                )}
                <td className={cx("num tabular-nums text-bone/65", cell)}>
                  <span dir="ltr" className="inline-block">
                    {row[tertiary]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
