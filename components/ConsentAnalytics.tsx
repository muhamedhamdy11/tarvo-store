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

  // The notice is docked over the page, so give the document enough bottom
  // padding for the last row of content to scroll clear of it.
  useEffect(() => {
    if (!open) {
      document.body.style.paddingBottom = "";
      return;
    }
    const card = cardRef.current;
    if (!card) return;
    const apply = () => {
      const gap = window.innerWidth >= 640 ? 24 : 12;
      document.body.style.paddingBottom = `${Math.ceil(
        card.getBoundingClientRect().height + gap
      )}px`;
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(card);
    window.addEventListener("resize", apply);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", apply);
      document.body.style.paddingBottom = "";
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

  if (!open) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[225] px-3 pb-3 sm:px-5 sm:pb-5 md:px-8 md:pb-6"
      role="dialog"
      aria-modal="false"
      aria-labelledby="consent-title"
    >
      <div
        ref={cardRef}
        className="consent-card mx-auto flex w-full max-w-[520px] flex-col gap-3 rounded-[12px] border border-bone/15 bg-[#0b0b0d]/95 px-4 py-3 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:ml-auto sm:mr-0 sm:max-w-[400px] sm:px-5 sm:py-4"
      >
        <div className="flex items-start gap-3">
          <span className="hidden h-8 w-8 shrink-0 place-items-center rounded-full border border-sand/25 text-sand sm:grid">
            <Mark className="h-4 w-4" hole={false} strokeWidth={2.6} />
          </span>
          <div className="min-w-0 flex-1">
            <p
              id="consent-title"
              className="text-[12px] font-semibold leading-tight text-bone sm:text-[12.5px]"
            >
              {t("consent.title")}
            </p>
            <p className="mt-1 text-[10.5px] leading-snug text-bone/70 sm:text-[11px]">
              {configured ? t("consent.copy") : t("consent.preview")}
            </p>
            {configured && (
              <Link
                href="/policies/privacy"
                className="mt-1 inline-block text-[10px] text-bone/55 underline decoration-bone/20 underline-offset-4 transition hover:text-bone"
              >
                {t("consent.learn")}
              </Link>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {configured && (
            <button
              type="button"
              onClick={() => choose("all")}
              className="rounded-full bg-bone px-4 py-2 text-[11px] font-semibold text-ink transition hover:bg-sand"
            >
              {t("consent.accept")}
            </button>
          )}
          <button
            type="button"
            onClick={() => choose("essential")}
            className="rounded-full border border-bone/25 px-3.5 py-2 text-[11px] font-medium text-bone/85 transition hover:border-bone hover:text-bone"
          >
            {configured ? t("consent.essential") : lang === "ar" ? "تمام" : "Got it"}
          </button>
          <Link
            href="/policies/privacy"
            className="px-1 text-[10.5px] text-bone/60 underline decoration-bone/20 underline-offset-4 transition hover:text-bone"
          >
            {lang === "ar" ? "سياسة الخصوصية" : "Privacy"}
          </Link>
        </div>
      </div>
    </div>
  );
}
