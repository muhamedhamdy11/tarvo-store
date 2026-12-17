"use client";

import { useEffect, useState } from "react";
import { resolveSocialLinks, SIZES_GUIDE } from "@/lib/data";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";

export function SizeGuide({
  open,
  onClose,
  kind,
  sizes,
}: {
  open: boolean;
  onClose: () => void;
  kind: "tops" | "bottoms";
  sizes?: string[];
}) {
  const { t, lang } = useLang();
  const [heightStr, setHeightStr] = useState("");
  const [weightStr, setWeightStr] = useState("");
  const [suggested, setSuggested] = useState<string | null>(null);
  const { settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const rows = (settings?.sizeGuide?.[kind] ?? SIZES_GUIDE[kind]) as Array<Record<string, string>>;
  const secondary = kind === "tops" ? "chest" : "waist";
  const tertiary = kind === "tops" ? "length" : "inseam";
  const showHip =
    kind === "bottoms" && rows.some((r) => (r.hip ?? "").trim() !== "");

  const suggestSize = () => {
    const h = Number(heightStr);
    const w = Number(weightStr);
    if (!h || !w) {
      setSuggested(null);
      return;
    }
    const bands: Array<[string, number, number]> =
      kind === "tops"
        ? [
            ["XS", 48, 55],
            ["S", 55, 65],
            ["M", 65, 75],
            ["L", 75, 85],
            ["XL", 85, 95],
            ["XXL", 95, 115],
          ]
        : [
            ["28", 53, 60],
            ["30", 60, 68],
            ["32", 68, 76],
            ["34", 76, 84],
            ["36", 84, 93],
            ["38", 93, 110],
          ];
    let idx = bands.findIndex(([, lo, hi]) => w >= lo && w < hi);
    if (idx < 0) idx = w < bands[0][1] ? 0 : bands.length - 1;
    if (h >= 188) idx = Math.min(idx + 1, bands.length - 1);
    else if (h <= 160 && idx > 0) idx -= 1;
    let size = bands[idx][0];
    const available = sizes?.length ? sizes : rows.map((r) => r.size);
    if (!available.includes(size)) {
      const order = bands.map((b) => b[0]);
      let best = available[0];
      let bestDist = Infinity;
      for (const a of available) {
        const d = Math.abs(order.indexOf(a) - idx);
        if (d < bestDist) {
          bestDist = d;
          best = a;
        }
      }
      size = best;
    }
    setSuggested(size);
  };

  return (
    <div className="fixed inset-0 z-[260] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-ink/80 backdrop-blur-md" onClick={onClose} />
      <div className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-bone/10 bg-[#0d0d10] p-6 sm:rounded-2xl md:p-10">
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="eyebrow mb-2">TARVO — {lang === "ar" ? "المقاسات" : "Sizing"}</p>
            <h3 className="display text-[30px]">{t("size.title")}</h3>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-bone/20 text-bone/60 transition hover:rotate-90 hover:text-bone"
            aria-label={t("common.close")}
          >
            <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-bone/50">
          {t("size.copy")}
        </p>

        <div className="mt-6 rounded-[3px] border border-bone/12 bg-bone/[0.03] p-4">
          <p className="text-[12px] font-medium text-bone/80">
            {lang === "ar" ? "اعرف مقاسك بالطول والوزن" : "Find your size by height & weight"}
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="field-label">{lang === "ar" ? "الطول (سم)" : "Height (cm)"}</span>
              <input
                className="field w-32"
                type="number"
                min={120}
                max={220}
                value={heightStr}
                dir="ltr"
                onChange={(e) => {
                  setHeightStr(e.target.value);
                  setSuggested(null);
                }}
              />
            </label>
            <label className="block">
              <span className="field-label">{lang === "ar" ? "الوزن (كجم)" : "Weight (kg)"}</span>
              <input
                className="field w-32"
                type="number"
                min={35}
                max={160}
                value={weightStr}
                dir="ltr"
                onChange={(e) => {
                  setWeightStr(e.target.value);
                  setSuggested(null);
                }}
              />
            </label>
            <button type="button" onClick={suggestSize} className="btn btn-bone !px-6 !py-3">
              <span>{lang === "ar" ? "احسب مقاسي" : "Find my size"}</span>
            </button>
          </div>
          {suggested && (
            <p className="mt-3 text-[12.5px] text-sand">
              {lang === "ar" ? `المقاس المناسب لك غالبًا: ${suggested}` : `Your likely size: ${suggested}`}
              <span className="mt-1 block text-[10.5px] text-bone/65">
                {lang === "ar"
                  ? "تقدير تقريبي بناءً على الطول والوزن — قارنه بجدول المقاسات بالسنتيمتر بالأسفل."
                  : "A rough estimate from height & weight — compare it with the centimetre chart below."}
              </span>
            </p>
          )}
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-start">
            <thead>
              <tr className="border-b border-bone/15">
                <th className="py-3 pe-4 text-start text-[9px] tracking-[0.18em] text-bone/65 uppercase">
                  {t("common.size")}
                </th>
                <th className="py-3 pe-4 text-start text-[9px] tracking-[0.18em] text-bone/65 uppercase">
                  {t(`size.${secondary}` as "size.chest")}
                </th>
                {showHip && (
                  <th className="py-3 pe-4 text-start text-[9px] tracking-[0.18em] text-bone/65 uppercase">
                    {t("size.hip")}
                  </th>
                )}
                <th className="py-3 pe-4 text-start text-[9px] tracking-[0.18em] text-bone/65 uppercase">
                  {t(`size.${tertiary}` as "size.length")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.size} className="border-b border-bone/8">
                  <td className="num py-3 pe-4 text-[13px] text-bone">{row.size}</td>
                  <td className="num py-3 pe-4 text-[12px] tabular-nums text-bone/65">
                    {row[secondary]}
                  </td>
                  {showHip && (
                    <td className="num py-3 pe-4 text-[12px] tabular-nums text-bone/65">
                      {row.hip || "—"}
                    </td>
                  )}
                  <td className="num py-3 pe-4 text-[12px] tabular-nums text-bone/65">
                    {row[tertiary]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex items-start justify-between gap-6 border-t border-bone/10 pt-4">
          <p className="text-[11px] text-bone/70">{t("size.note")}</p>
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
    </div>
  );
}
