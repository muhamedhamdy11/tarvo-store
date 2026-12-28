"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  applyPolicyOverrides,
  buildPolicies,
  POLICY_UPDATED,
} from "@/lib/policies";
import { useCatalogMeta } from "@/lib/catalog/context";
import { maxZoneRate, minZoneRate } from "@/lib/shipping";
import { useLang } from "@/lib/i18n";
import { resolveSocialLinks, BRAND, DEFAULT_SETTINGS } from "@/lib/data";
import { Mark } from "../Logo";

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <path
        d="M5 12h14m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PolicyIndex() {
  const { t, bi, lang } = useLang();
  const { settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);
  const POLICIES = useMemo(
    () =>
      applyPolicyOverrides(
        buildPolicies({
          codFee: settings?.codFee ?? BRAND.codFee,
          exchangeFee: settings?.exchangeFee ?? BRAND.exchangeFee,
          shippingFrom: minZoneRate(settings),
          shippingTo: maxZoneRate(settings),
          freeShippingThreshold: settings?.freeShippingThreshold ?? DEFAULT_SETTINGS.freeShippingThreshold,
        }),
        settings?.policies
      ),
    [settings]
  );
  const lines = t("policy.indexTitle").split("\n").filter(Boolean);

  return (
    <section className="relative overflow-hidden pb-24 pt-[116px] md:pt-[144px]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-48 start-1/2 h-[620px] w-[620px] -translate-x-1/2 rounded-full opacity-[0.12] blur-[120px] rtl:translate-x-1/2"
        style={{
          background: "radial-gradient(circle, #c9ad8b 0%, transparent 66%)",
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-[46%] hidden select-none text-center font-brand text-[18vw] leading-none text-bone/[0.022] lg:block"
      >
        {lang === "ar" ? "قانوني" : "LEGAL"}
      </span>

      <div className="wrap relative">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bone/10 pb-4 text-[9px] uppercase tracking-[0.18em] text-bone/55">
          <span>
            {lang === "ar" ? "TARVO" : "TARVO"} / {t("footer.legal")}
          </span>
          <span>
            {t("policy.updated")} · {bi(POLICY_UPDATED)}
          </span>
        </div>

        <div className="mt-12 grid gap-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
          <div className="lg:sticky lg:top-[104px] lg:self-start">
            <p className="eyebrow">
              <span className="dot-live" />
              {t("policy.indexKicker")}
            </p>
            <h1 className="display mt-6 text-[clamp(2.25rem,6.8vw,6.2rem)]">
              {lines[0]}
              {lines[1] && (
                <span className="display-italic mt-1 block text-sand">
                  {lines[1]}
                </span>
              )}
            </h1>
            <p className="lead mt-8 max-w-[42ch]">{t("policy.indexCopy")}</p>

            <div className="mt-10 flex items-center gap-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-sand/25 text-sand">
                <Mark className="h-7 w-7" hole={false} strokeWidth={2.2} />
              </span>
              <span className="h-px flex-1 bg-bone/12" />
              <span className="text-[9.5px] uppercase tracking-[0.18em] text-bone/55">
                {t("policy.documents")}
              </span>
            </div>
          </div>

          <div>
            <ul className="border-t border-bone/12">
              {POLICIES.map((policy, i) => (
                <li key={policy.slug} className="border-b border-bone/12">
                  <Link
                    href={`/policies/${policy.slug}`}
                    className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-4 py-7 transition md:gap-6 md:py-8"
                  >
                    <span className="num pt-1.5 text-[10px] tabular-nums text-sand/60">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[9.5px] uppercase tracking-[0.18em] text-bone/55">
                        {bi(policy.label)}
                      </span>
                      <span className="display mt-2 block text-[clamp(1.45rem,2.6vw,2.05rem)] leading-[1.28] transition-colors duration-300 group-hover:text-sand">
                        {bi(policy.title)}
                      </span>
                      <span className="mt-2.5 block max-w-[46ch] text-[11.5px] leading-relaxed text-bone/65 md:text-[12px]">
                        {bi(policy.intro)}
                      </span>
                      <span className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] uppercase tracking-[0.14em] text-bone/55">
                        <span>{bi(policy.reading)}</span>
                        <span className="h-1 w-1 rounded-full bg-bone/20" />
                        <span>
                          {policy.sections.length} {t("policy.sections")}
                        </span>
                      </span>
                    </span>
                    <span className="mt-2 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-bone/15 text-bone/70 transition duration-500 group-hover:border-sand group-hover:bg-sand group-hover:text-ink md:mt-4 md:h-11 md:w-11">
                      <Arrow className="h-3.5 w-3.5 rtl:rotate-180" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative mt-16 overflow-hidden border border-bone/12 bg-[#0c0c0f] p-6 md:mt-24 md:p-10">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sand/60 to-transparent" />
          <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="eyebrow">{t("policy.helpTitle")}</p>
              <p className="mt-4 max-w-[44ch] text-[13px] leading-relaxed text-bone/70">
                {t("policy.helpCopy")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={socialLinks.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-bone !px-5 !py-3"
              >
                {t("policy.whatsappCta")}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
