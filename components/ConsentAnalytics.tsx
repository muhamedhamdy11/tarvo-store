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
      <div className="consent-card mx-auto max-w-[660px] overflow-hidden rounded-[4px] border border-bone/15 bg-[#0b0b0d]/95 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-sand/60 to-transparent" />
        <div className="flex items-start gap-4 px-5 py-4 md:px-6 md:py-5">
          <span className="mt-1 hidden h-9 w-9 shrink-0 place-items-center rounded-full border border-sand/25 text-sand sm:grid">
            <Mark className="h-5 w-5" hole={false} strokeWidth={2.6} />
          </span>
          <div className="min-w-0 flex-1">
            <p
              id="consent-title"
              className="display text-[19px] leading-tight md:text-[21px]"
            >
              {t("consent.title")}
            </p>
            <p className="mt-2 max-w-[58ch] text-[11.5px] leading-relaxed text-bone/50">
              {t("consent.copy")}
            </p>
            {!configured && (
              <p className="mt-2 max-w-[58ch] text-[10.5px] leading-relaxed text-bone/60">
                {t("consent.preview")}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
              {configured && (
                <button
                  onClick={() => choose("all")}
                  className="btn btn-bone !px-4 !py-2 !text-[9px]"
                >
                  {t("consent.accept")}
                </button>
              )}
              <button
                onClick={() => choose("essential")}
                className="inline-block py-1.5 text-[9.5px] tracking-[0.16em] text-bone/55 uppercase underline decoration-bone/20 underline-offset-4 transition hover:text-bone hover:decoration-bone/50"
              >
                {configured ? t("consent.essential") : lang === "ar" ? "تمام" : "Got it"}
              </button>
              <Link
                href="/policies/privacy"
                className="inline-block py-1.5 text-[9.5px] tracking-[0.12em] text-bone/60 underline decoration-bone/15 underline-offset-4 transition hover:text-bone/80"
              >
                {t("consent.learn")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
