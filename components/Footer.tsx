"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { resolveSocialLinks } from "@/lib/data";
import { useCatalogMeta } from "@/lib/catalog/context";
import { manualWallet } from "@/lib/manual-wallet";
import { openConsentManager } from "@/lib/analytics";
import { Wordmark } from "./Logo";

export function Footer() {
  const { t, lang } = useLang();
  const { settings, payment } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);
  // Payment badges mirror what checkout actually offers right now.
  const manualActive = manualWallet(settings).active;
  const paymentBadges = [
    ...(payment?.onlineWallet
      ? [lang === "ar" ? "محفظة إلكترونية" : "MOBILE WALLET"]
      : []),
    ...(manualActive ? [lang === "ar" ? "محفظة" : "WALLET"] : []),
    lang === "ar" ? "الدفع عند الاستلام" : "CASH ON DELIVERY",
  ];

  const columns = [
    {
      title: t("footer.shop"),
      links: [
        { label: t("nav.shop"), href: "/shop" },
        { label: t("nav.lookbook"), href: "/#lookbook" },
      ],
    },
    {
      title: t("footer.help"),
      links: [
        { label: t("footer.shipping"), href: "/policies/shipping" },
        { label: t("footer.returns"), href: "/policies/returns" },
        { label: t("footer.track"), href: "/orders" },
        { label: t("footer.size"), href: "/size-guide" },
        { label: t("footer.faq"), href: "/faq" },
        { label: t("footer.contact"), href: socialLinks.whatsappUrl },
        { label: "tarvo.eg@gmail.com", href: "mailto:tarvo.eg@gmail.com" },
      ],
    },
    {
      title: t("footer.about"),
      links: [
        { label: t("footer.story"), href: "/about" },
        { label: t("footer.materials"), href: "/about#materials" },
        { label: t("footer.instagram"), href: socialLinks.instagramUrl },
        { label: t("footer.whatsapp"), href: socialLinks.whatsappUrl },
        { label: socialLinks.whatsappLabel, href: `tel:+${socialLinks.whatsappDigits}` },
        { label: t("footer.facebook"), href: socialLinks.facebookUrl },
        { label: "TikTok", href: socialLinks.tiktokUrl },
      ],
    },
  ].map((col) => ({ ...col, links: col.links.filter((l) => l.href) }));

  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="relative overflow-hidden border-t border-bone/10 bg-ink">
      <div className="wrap relative z-10 pb-10 pt-20">
        <div className="grid gap-14 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Wordmark className="text-[30px] text-bone" />
            <div className="mt-6 max-w-sm">
              {t("footer.note")
                .split("\n")
                .map((line, i) => (
                  <p
                    key={i}
                    className={
                      i === 0
                        ? "text-[15px] font-medium leading-relaxed text-bone"
                        : "mt-2 text-[12px] leading-relaxed text-bone/60"
                    }
                  >
                    {line}
                  </p>
                ))}
            </div>
            <div className="mt-8 flex items-center gap-3 text-[10px] tracking-[0.18em] text-bone/65 uppercase">
              <span className="dot-live" />
              {t("home.kicker")}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-x-5 gap-y-10 sm:gap-10">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="mb-3.5 text-[9px] tracking-[0.22em] text-bone/60 uppercase">
                  {col.title}
                </p>
                <ul className="space-y-1">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {link.href.startsWith("http") || link.href.startsWith("tel:") || link.href.startsWith("mailto:") ? (
                        <a
                          href={link.href}
                          target={link.href.startsWith("http") ? "_blank" : undefined}
                          rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                          className="inline-block py-1 text-[12.5px] text-bone/65 transition hover:text-bone"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="inline-block py-1 text-[12.5px] text-bone/65 transition hover:text-bone"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 border-t border-bone/10 pt-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[9.5px] tracking-[0.16em] text-bone/55 uppercase">
              <span>{t("common.copy")}</span>
              <span className="hidden text-bone/20 md:inline">·</span>
              <span>{t("common.madeIn")}</span>
            </div>

            <nav
              aria-label={t("footer.legal")}
              className="flex flex-wrap items-center gap-x-5 gap-y-0 text-[9.5px] tracking-[0.14em] text-bone/60 uppercase"
            >
              <Link
                href="/policies/privacy"
                className="inline-block py-1.5 transition hover:text-bone"
              >
                {t("footer.privacy")}
              </Link>
              <Link
                href="/policies/terms"
                className="inline-block py-1.5 transition hover:text-bone"
              >
                {t("footer.terms")}
              </Link>
              <Link
                href="/policies"
                className="inline-block py-1.5 transition hover:text-bone"
              >
                {t("footer.legal")}
              </Link>
              <button
                onClick={openConsentManager}
                className="inline-block py-1.5 uppercase transition hover:text-bone"
              >
                {t("footer.cookies")}
              </button>
            </nav>
          </div>

          <div className="mt-6 flex flex-col gap-4 border-t border-bone/[0.06] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {paymentBadges.map((m) => (
                <span
                  key={m}
                  className="rounded border border-bone/12 px-2 py-1 text-[9px] tracking-[0.12em] text-bone/55"
                >
                  {m}
                </span>
              ))}
            </div>
            <button
              onClick={scrollTop}
              className="flex items-center gap-2 py-1.5 text-[9.5px] tracking-[0.16em] text-bone/70 uppercase transition hover:text-bone"
            >
              {t("footer.top")}
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
                <path d="M12 19V5m-6 6 6-6 6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none relative -mb-6 select-none text-center font-brand text-[19vw] leading-[0.7] text-bone/[0.035]"
        style={{ letterSpacing: "0.02em" }}
      >
        TARVO
      </div>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink to-transparent" />
      <span className="sr-only">{lang === "ar" ? "TARVO" : "TARVO"}</span>
    </footer>
  );
}
