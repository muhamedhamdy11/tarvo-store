"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyPolicyOverrides,
  buildPolicies,
  POLICY_SLUGS,
  POLICY_UPDATED,
  type Policy,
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

export function PolicyView({ policy: policyProp }: { policy: Policy }) {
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
  const policy = POLICIES.find((p) => p.slug === policyProp.slug) ?? policyProp;
  const idx = POLICY_SLUGS.indexOf(policy.slug);
  const prev = POLICIES[(idx - 1 + POLICIES.length) % POLICIES.length];
  const next = POLICIES[(idx + 1) % POLICIES.length];
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(policy.sections[0]?.id ?? "");
  const ticking = useRef(false);

  useEffect(() => {
    const update = () => {
      ticking.current = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [policy.slug]);

  useEffect(() => {
    setActive(policy.sections[0]?.id ?? "");
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-policy-section]")
    );
    if (!nodes.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: 0 }
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [policy.slug, policy.sections]);

  const plainTitle = bi(policy.title).replace(/[.。]$/, "");
  const num = String(idx + 1).padStart(2, "0");

  return (
    <>
      <div
        aria-hidden
        className="fixed inset-x-0 top-0 z-[140] h-[2px] bg-bone/[0.06]"
      >
        <div
          className="h-full origin-left bg-sand/80 transition-transform duration-150 ease-out rtl:origin-right"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <section className="relative overflow-hidden pb-24 pt-[120px] md:pt-[136px]">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 end-[-12%] hidden h-[560px] w-[560px] rounded-full opacity-[0.13] blur-[110px] md:block"
          style={{
            background: "radial-gradient(circle, #c9ad8b 0%, transparent 68%)",
          }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute end-[-0.06em] top-[64px] hidden select-none font-brand text-[16vw] leading-none text-bone/[0.025] lg:block"
        >
          {num}
        </span>

        <div className="wrap relative">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bone/10 pb-4 text-[9px] uppercase tracking-[0.18em] text-bone/55">
            <Link
              href="/policies"
              className="-my-2 inline-flex items-center gap-2.5 py-2 transition hover:text-bone"
            >
              <Arrow className="h-3 w-3 rotate-180 rtl:rotate-0" />
              {t("policy.back")}
            </Link>
            <span>
              {lang === "ar" ? "TARVO" : "TARVO"} — {t("footer.legal")}
            </span>
          </div>

          <div className="mt-10 grid gap-12 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-16 xl:gap-24">
            <aside className="hidden lg:block">
              <div className="sticky top-[calc(var(--header-h)_+_16px)]">
                <p className="tiny">{t("footer.legal")}</p>
                <nav aria-label={t("footer.legal")} className="mt-4">
                  <ul className="space-y-0.5">
                    {POLICIES.map((p, i) => {
                      const isActive = p.slug === policy.slug;
                      return (
                        <li key={p.slug}>
                          <Link
                            href={`/policies/${p.slug}`}
                            aria-current={isActive ? "page" : undefined}
                            className={`group flex items-center gap-3 rounded-[2px] px-2 py-2 text-[11.5px] transition ${
                              isActive
                                ? "bg-bone/[0.05] text-bone"
                                : "text-bone/70 hover:text-bone"
                            }`}
                          >
                            <span className="num text-[9.5px] tabular-nums text-sand/50">
                              {String(i + 1).padStart(2, "0")}
                            </span>
                            <span>{bi(p.label)}</span>
                            {isActive && (
                              <span className="ms-auto h-1 w-1 rounded-full bg-sand" />
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <div className="mt-8 border-t border-bone/10 pt-5">
                  <p className="tiny">{t("policy.onThisPage")}</p>
                  <ul className="mt-3 space-y-2 border-s border-bone/10 ps-4">
                    {policy.sections.map((section, i) => (
                      <li key={section.id}>
                        <a
                          href={`#${section.id}`}
                          className={`group flex gap-2.5 py-1 text-[10.5px] leading-relaxed transition ${
                            active === section.id
                              ? "text-sand"
                              : "text-bone/60 hover:text-bone/75"
                          }`}
                        >
                          <span className="num pt-[1px] text-[9px] tabular-nums opacity-60">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span>{bi(section.title)}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 border-t border-bone/10 pt-5">
                  <p className="flex items-center gap-2 text-[9px] uppercase tracking-[0.16em] text-bone/55">
                    {t("policy.updated")}
                  </p>
                  <p className="mt-1.5 text-[11px] text-bone/55">
                    {bi(POLICY_UPDATED)}
                  </p>
                  <a
                    href={socialLinks.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="-mt-2 inline-flex items-center gap-2 py-2 text-[10.5px] text-sand/85 underline decoration-sand/30 underline-offset-4 transition hover:text-sand"
                  >
                    {t("footer.whatsapp")}
                  </a>
                  <a
                    href={`mailto:${BRAND.email}`}
                    dir="ltr"
                    className="block text-[10.5px] text-sand/85 underline decoration-sand/30 underline-offset-4 transition hover:text-sand"
                  >
                    {BRAND.email}
                  </a>
                </div>
              </div>
            </aside>

            <article className="mx-auto min-w-0 max-w-[780px] lg:mx-0">
              <p className="eyebrow">
                <span className="dot-live" />
                {bi(policy.label)} —{" "}
                <span dir="ltr" className="num">
                  {num} / {String(POLICIES.length).padStart(2, "0")}
                </span>
              </p>
              <h1 className="display mt-6 text-[clamp(2.7rem,6vw,5.2rem)]">
                {plainTitle}
                <span className="text-sand">.</span>
              </h1>
              <p className="mt-6 max-w-[54ch] text-[15px] leading-[1.9] text-bone/55 md:text-[16.5px]">
                {bi(policy.intro)}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[9.5px] uppercase tracking-[0.16em] text-bone/55">
                <span>
                  {t("policy.updated")} · {bi(POLICY_UPDATED)}
                </span>
                <span className="h-1 w-1 rounded-full bg-bone/20" />
                <span>{bi(policy.reading)}</span>
                <span className="h-1 w-1 rounded-full bg-bone/20" />
                <span>
                  {policy.sections.length} {t("policy.sections")}
                </span>
              </div>

              {policy.stats && (
                <div className="mt-10 grid grid-cols-3 border-y border-bone/10">
                  {policy.stats.map((stat, i) => (
                    <div
                      key={stat.label.en}
                      className={`py-6 pe-4 ${i > 0 ? "border-s border-bone/10 ps-5" : ""}`}
                    >
                      <p className="display text-[clamp(1.5rem,3.2vw,2.3rem)] leading-none text-sand">
                        <span dir="ltr" className="inline-block whitespace-nowrap">
                          {bi(stat.value)}
                        </span>
                      </p>
                      <p className="mt-2.5 text-[9.5px] leading-relaxed uppercase tracking-[0.12em] text-bone/60">
                        {bi(stat.label)}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <details className="mt-8 border border-bone/10 px-4 py-3.5 lg:hidden">
                <summary className="cursor-pointer list-none text-[9.5px] uppercase tracking-[0.16em] text-bone/55 marker:hidden">
                  <span className="inline-flex w-full items-center justify-between gap-3">
                    {t("policy.onThisPage")}
                    <span className="text-[14px] text-bone/55">+</span>
                  </span>
                </summary>
                <ul className="mt-4 grid gap-2 border-t border-bone/10 pt-4">
                  {policy.sections.map((section, i) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="flex gap-2.5 py-1.5 text-[11.5px] text-bone/70 transition hover:text-bone"
                      >
                        <span className="num text-[9px] text-sand/50">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {bi(section.title)}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>

              <div className="mt-12">
                {policy.sections.map((section, i) => (
                  <section
                    key={section.id}
                    id={section.id}
                    data-policy-section
                    className="scroll-mt-28 border-t border-bone/10 py-10 first:border-t-0 first:pt-0 md:py-12"
                  >
                    <div className="grid gap-1.5 md:grid-cols-[44px_minmax(0,1fr)] md:gap-7">
                      <span className="num text-[10px] tabular-nums text-sand/60 md:pt-2">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h2 className="display text-[clamp(1.55rem,2.7vw,2.15rem)] leading-[1.1]">
                          {bi(section.title)}
                        </h2>
                        <div className="mt-5 space-y-4">
                          {section.body.map((paragraph, j) => (
                            <p
                              key={j}
                              className="text-[13.5px] leading-[1.95] text-bone/60 md:text-[14px]"
                            >
                              {bi(paragraph)}
                            </p>
                          ))}
                        </div>
                        {section.points && (
                          <ul className="mt-6 space-y-3 border-s-2 border-sand/35 ps-5">
                            {section.points.map((point, j) => (
                              <li
                                key={j}
                                className="flex gap-3 text-[12.5px] leading-relaxed text-bone/70"
                              >
                                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-sand/70" />
                                <span>{bi(point)}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </section>
                ))}
              </div>

              <div className="relative mt-4 overflow-hidden border border-bone/12 bg-[#0c0c0f] p-6 md:p-8">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sand/60 to-transparent" />
                <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="eyebrow">{t("policy.helpTitle")}</p>
                    <p className="mt-3 max-w-[36ch] text-[12.5px] leading-relaxed text-bone/70">
                      {t("policy.helpCopy")}
                    </p>
                    <p className="mt-3 text-[12.5px] text-bone/70">
                      {t("policy.contact")}:{" "}
                      <a
                        href={`mailto:${BRAND.email}`}
                        dir="ltr"
                        className="inline-block text-sand/85 underline decoration-sand/30 underline-offset-4 transition hover:text-sand"
                      >
                        {BRAND.email}
                      </a>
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

              <nav
                aria-label={t("policy.back")}
                className="mt-4 grid gap-3 sm:grid-cols-2"
              >
                <Link
                  href={`/policies/${prev.slug}`}
                  className="group flex items-center gap-4 border border-bone/10 p-5 transition hover:border-bone/30"
                >
                  <Arrow className="h-4 w-4 rotate-180 text-bone/55 transition group-hover:-translate-x-1 group-hover:text-sand rtl:rotate-0 rtl:group-hover:translate-x-1" />
                  <span className="min-w-0">
                    <span className="block text-[9px] uppercase tracking-[0.18em] text-bone/55">
                      {t("policy.prev")} — {String(((idx - 1 + POLICIES.length) % POLICIES.length) + 1).padStart(2, "0")}
                    </span>
                    <span className="display mt-1 block truncate text-[17px]">
                      {bi(prev.label)}
                    </span>
                  </span>
                </Link>
                <Link
                  href={`/policies/${next.slug}`}
                  className="group flex items-center justify-between gap-4 border border-bone/10 p-5 text-end transition hover:border-bone/30"
                >
                  <span className="min-w-0">
                    <span className="block text-[9px] uppercase tracking-[0.18em] text-bone/55">
                      {t("policy.next")} — {String(((idx + 1) % POLICIES.length) + 1).padStart(2, "0")}
                    </span>
                    <span className="display mt-1 block truncate text-[17px]">
                      {bi(next.label)}
                    </span>
                  </span>
                  <Arrow className="h-4 w-4 text-bone/55 transition group-hover:translate-x-1 group-hover:text-sand rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </Link>
              </nav>

              <div className="mt-10 flex items-center gap-3 text-[9.5px] uppercase tracking-[0.16em] text-bone/55">
                <Mark className="h-4 w-4 text-sand/35" hole={false} strokeWidth={2.6} />
                {lang === "ar" ? "TARVO — مصر" : "TARVO — Egypt"}
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
