"use client";

import { resolveSocialLinks, SIZES_GUIDE } from "@/lib/data";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";

function GuideTable({ kind }: { kind: "tops" | "bottoms" }) {
  const { t, bi } = useLang();
  const { settings } = useCatalogMeta();
  const rows = (settings?.sizeGuide?.[kind] ?? SIZES_GUIDE[kind]) as Array<Record<string, string>>;
  const secondary = kind === "tops" ? "chest" : "waist";
  const tertiary = kind === "tops" ? "length" : "inseam";
  const showHip =
    kind === "bottoms" && rows.some((r) => (r.hip ?? "").trim() !== "");

  return (
    <div>
      <h2 className="display text-[20px]">
        {kind === "tops"
          ? bi({ en: "Tops", ar: "قطع علوية" })
          : bi({ en: "Bottoms", ar: "قطع سفلية" })}
      </h2>
      <div className="mt-4 overflow-x-auto">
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
    </div>
  );
}

export function SizeGuidePageClient() {
  const { t, lang } = useLang();
  const { settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);

  return (
    <section className="relative overflow-hidden pb-24 pt-[120px] md:pt-[136px]">
      <div className="wrap relative max-w-3xl">
        <p className="eyebrow mb-2">
          TARVO — {lang === "ar" ? "المقاسات" : "Sizing"}
        </p>
        <h1 className="display text-[clamp(1.8rem,4vw,2.6rem)]">{t("size.title")}</h1>
        <p className="lead mt-4 max-w-xl">{t("size.copy")}</p>

        <div className="mt-10 grid gap-12">
          <GuideTable kind="tops" />
          <GuideTable kind="bottoms" />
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
