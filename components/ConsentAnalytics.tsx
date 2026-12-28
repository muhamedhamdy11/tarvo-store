"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import {
  CONSENT_EVENT,
  OPEN_CONSENT_EVENT,
  analyticsConfigured,
  flushQueue,
  getConsent,
  loadAnalytics,
  pageview,
  writeConsent,
  type ConsentChoice,
} from "@/lib/analytics";
import { Mark } from "./Logo";

export function ConsentAnalytics() {
  const pathname = usePathname();
  const { t, lang } = useLang();
  const [consent, setConsent] = useState<ConsentChoice | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const lastPath = useRef<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const configured = analyticsConfigured();

  useEffect(() => {
    const stored = getConsent();
    setConsent(stored);
    setReady(true);
    if (!stored && configured) {
      const timer = window.setTimeout(() => setOpen(true), 1800);
      return () => window.clearTimeout(timer);
    }
  }, [configured]);

  useEffect(() => {
    const onConsent = (event: Event) =>
      setConsent((event as CustomEvent<ConsentChoice>).detail);
    const onOpen = () => setOpen(true);
    window.addEventListener(CONSENT_EVENT, onConsent);
    window.addEventListener(OPEN_CONSENT_EVENT, onOpen);
    return () => {
      window.removeEventListener(CONSENT_EVENT, onConsent);
      window.removeEventListener(OPEN_CONSENT_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (consent !== "all") return;
    loadAnalytics();
    flushQueue();
  }, [consent]);

  // Let the floating docks (TAVI, socials) step up while the notice is open
  // on phones so nothing covers the buttons.
  useEffect(() => {
    if (open) document.documentElement.dataset.consentOpen = "true";
    else delete document.documentElement.dataset.consentOpen;
    return () => {
      delete document.documentElement.dataset.consentOpen;
    };
  }, [open]);

  // The notice is docked over the page. Two things have to stay clear of it:
  // the last row of content (bottom padding) and any buy bar pinned to the
  // bottom of the viewport - the product page's sticky bar and the mobile
  // dock. Measure the visible bar, publish its height as --buy-bar-h so the
  // card can sit above it, and pad the page by both.
  useEffect(() => {
    if (!open) {
      document.body.style.paddingBottom = "";
      return;
    }
    const card = cardRef.current;
    if (!card) return;
    const root = document.documentElement;
    let frame = 0;
    const apply = () => {
      frame = 0;
      const viewport = window.innerHeight;
      let bar = 0;
      document
        .querySelectorAll<HTMLElement>(".bottom-dock, [data-buy-bar]")
        .forEach((el) => {
          const style = window.getComputedStyle(el);
          if (style.display === "none" || style.visibility === "hidden") return;
          const rect = el.getBoundingClientRect();
          // Bars hidden off the bottom edge (translate-y-full) are parked, not shown.
          if (rect.height < 8 || rect.top >= viewport - 2) return;
          bar = Math.max(bar, rect.height);
        });
      bar = Math.round(bar);
      const height = Math.ceil(card.getBoundingClientRect().height);
      const gap = window.innerWidth >= 640 ? 24 : 12;
      root.style.setProperty("--buy-bar-h", `${bar}px`);
      root.style.setProperty("--consent-h", `${height}px`);
      // On a product page the big title sits just above the buy bar; the notice
      // would cover the product name. Lift the notice clear of the heading.
      let lift = 0;
      const heading = document.querySelector("h1");
      if (heading && window.innerWidth < 640) {
        const baseBottom = viewport - bar - gap;
        const headRect = heading.getBoundingClientRect();
        const baseTop = baseBottom - height;
        if (headRect.bottom > baseTop && headRect.top < baseBottom) {
          lift = Math.min(Math.ceil(baseBottom - headRect.top) + 8, 160);
        }
      }
      root.style.setProperty("--consent-lift", `${Math.max(lift, 0)}px`);
      document.body.style.paddingBottom =
        window.innerWidth < 640 ? "" : `${height + gap + bar}px`;
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(apply);
    };
    apply();
    const observer = new ResizeObserver(schedule);
    observer.observe(card);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
      document.body.style.paddingBottom = "";
      root.style.removeProperty("--buy-bar-h");
      root.style.removeProperty("--consent-h");
      root.style.removeProperty("--consent-lift");
    };
  }, [open]);

  useEffect(() => {
    if (consent !== "all") return;
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    pageview(pathname);
  }, [pathname, consent]);

  const choose = (choice: ConsentChoice) => {
    const previous = getConsent();
    writeConsent(choice);
    setConsent(choice);
    setOpen(false);
    if (previous === "all" && choice === "essential") {
      window.location.reload();
    }
  };

  if (!ready) return null;

  // The studio has its own chrome; a storefront cookie notice has no business
  // covering the dashboard on a phone.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;

  if (!open) return null;

  return (
    <div
      className="pointer-events-none relative z-[225] px-3 pb-3 transition-[bottom] duration-300 ease-out max-sm:mt-[104px] sm:fixed sm:inset-x-0 sm:px-5 sm:pb-5 md:px-8 md:pb-6"
      style={{ bottom: "calc(var(--buy-bar-h, 0px) + var(--consent-lift, 0px))" }}
      role="dialog"
      aria-modal="false"
      aria-labelledby="consent-title"
    >
      <div
        ref={cardRef}
        className="consent-card pointer-events-auto me-auto ms-0 flex w-full max-w-[290px] flex-col gap-3 rounded-[12px] max-sm:max-w-none max-sm:rounded-[8px] border border-bone/15 bg-[#0b0b0d]/95 px-4 py-3 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl max-sm:flex-row max-sm:items-center max-sm:gap-2 max-sm:px-3 max-sm:py-2.5 sm:max-w-[340px] sm:px-4 sm:py-3"
      >
        <div className="flex items-start gap-3">
          <span className="hidden h-8 w-8 shrink-0 place-items-center rounded-full border border-sand/25 text-sand sm:grid">
            <Mark className="h-4 w-4" hole={false} strokeWidth={2.6} />
          </span>
          <div className="min-w-0 flex-1">
            <p
              id="consent-title"
              className="text-[11px] font-semibold leading-tight text-bone sm:text-[12.5px]"
            >
              {t("consent.title")}
            </p>
            <p className="mt-1 hidden text-[10.5px] leading-snug text-bone/70 sm:block sm:text-[11px]">
              {configured ? t("consent.copy") : t("consent.preview")}
            </p>
            {configured && (
              <Link
                href="/policies/privacy"
                className="mt-1 hidden text-[10px] text-bone/55 underline decoration-bone/20 underline-offset-4 transition hover:text-bone sm:inline-block"
              >
                {t("consent.learn")}
              </Link>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-nowrap items-center gap-1.5 sm:flex-wrap sm:gap-2">
          {configured && (
            <button
              type="button"
              onClick={() => choose("all")}
              className="rounded-full bg-bone px-3 py-1.5 text-[10.5px] font-semibold text-ink transition hover:bg-sand sm:px-4 sm:py-2 sm:text-[11px]"
            >
              {t("consent.accept")}
            </button>
          )}
          <button
            type="button"
            onClick={() => choose("essential")}
            className="rounded-full border border-bone/25 px-3 py-1.5 text-[10.5px] font-medium text-bone/85 transition hover:border-bone hover:text-bone sm:px-3.5 sm:py-2 sm:text-[11px]"
          >
            {configured ? t("consent.essential") : lang === "ar" ? "تمام" : "Got it"}
          </button>
        </div>
      </div>
    </div>
  );
}
