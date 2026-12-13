"use client";

import { useEffect } from "react";
import { SIZES_GUIDE, WHATSAPP_URL } from "@/lib/data";
import { useLang } from "@/lib/i18n";

export function SizeGuide({
  open,
  onClose,
  kind,
}: {
  open: boolean;
  onClose: () => void;
  kind: "tops" | "bottoms";
}) {
  const { t, lang } = useLang();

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

  const rows = SIZES_GUIDE[kind] as Array<Record<string, string>>;
  const secondary = kind === "tops" ? "chest" : "waist";
  const tertiary = kind === "tops" ? "length" : "inseam";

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

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-start">
            <thead>
              <tr className="border-b border-bone/15">
                <th className="py-3 pe-4 text-start text-[9px] tracking-[0.18em] text-bone/40 uppercase">
                  {t("common.size")}
                </th>
                <th className="py-3 pe-4 text-start text-[9px] tracking-[0.18em] text-bone/40 uppercase">
                  {t(`size.${secondary}` as "size.chest")}
                </th>
                <th className="py-3 pe-4 text-start text-[9px] tracking-[0.18em] text-bone/40 uppercase">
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
                  <td className="num py-3 pe-4 text-[12px] tabular-nums text-bone/65">
                    {row[tertiary]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex items-start justify-between gap-6 border-t border-bone/10 pt-4">
          <p className="text-[11px] text-bone/45">{t("size.note")}</p>
          <a
            href={WHATSAPP_URL}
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
