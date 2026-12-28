"use client";

import { useEffect, useRef, useState } from "react";
import { resolveSocialLinks, SIZES_GUIDE } from "@/lib/data";
import { cx } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";
import { FitFinder } from "./FitFinder";

export function SizeGuide({
  open,
  onClose,
  kind,
  sizes,
  availableSizes,
  onPick,
  initialView = "finder",
}: {
  open: boolean;
  onClose: () => void;
  kind: "tops" | "bottoms";
  sizes?: string[];
  /** Sizes in stock right now, so the finder never suggests a sold-out one. */
  availableSizes?: string[];
  /** Select a suggested size on the product page. */
  onPick?: (size: string) => void;
  initialView?: "finder" | "chart";
}) {
  const { t, lang } = useLang();
  const [highlight, setHighlight] = useState<string | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const { settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || initialView !== "chart") return;
    const id = requestAnimationFrame(() =>
      chartRef.current?.scrollIntoView({ block: "start" })
    );
    return () => cancelAnimationFrame(id);
  }, [open, initialView]);

  if (!open) return null;

  const rows = (settings?.sizeGuide?.[kind] ?? SIZES_GUIDE[kind]) as Array<Record<string, string>>;
  const secondary = kind === "tops" ? "chest" : "waist";
  const tertiary = kind === "tops" ? "length" : "inseam";
  const showHip =
    kind === "bottoms" && rows.some((r) => (r.hip ?? "").trim() !== "");
  const available = (availableSizes?.length ? availableSizes : sizes) ?? undefined;

  return (
    <div className="fixed inset-0 z-[260] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-ink/80 backdrop-blur-md" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("size.title")}
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-bone/10 bg-[#0d0d10] p-6 sm:rounded-2xl md:p-10"
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="eyebrow mb-2">TARVO — {lang === "ar" ? "المقاسات" : "Sizing"}</p>
            <h3 className="display text-[30px]">{t("size.title")}</h3>
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-bone/20 text-bone/60 transition hover:rotate-90 hover:text-bone"
            aria-label={t("common.close")}
          >
            <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-bone/70">
          {t("size.copy")}
        </p>

        <div className="mt-6">
          <FitFinder
            kind={kind}
            rows={rows}
            availableSizes={available}
            onPick={onPick}
            onResult={setHighlight}
          />
        </div>

        <div ref={chartRef} className="mt-8 scroll-mt-6">
          <p className="eyebrow mb-3">{t("fit.chart")}</p>
          <div className="w-full max-w-full overflow-x-auto">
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

        <div className="mt-6 flex flex-wrap items-start justify-between gap-6 border-t border-bone/10 pt-4">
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
    </div>
  );
}
