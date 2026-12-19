"use client";

import Link from "next/link";
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { resolveSocialLinks } from "@/lib/data";
import { useCatalogMeta } from "@/lib/catalog/context";
import { track } from "@/lib/analytics";
import { RotatingSeal } from "../Seal";
import { Turnstile } from "@/components/security/Turnstile";

type State = "idle" | "sending" | "done" | "error" | "unavailable";

export function Newsletter() {
  const { t, lang } = useLang();
  const { settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [state, setState] = useState<State>("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
      setState("error");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: clean,
          lang,
          source: "homepage",
          company,
          turnstileToken,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { code?: string };
      if (!res.ok) {
        setState(data.code === "not_configured" ? "unavailable" : "error");
        return;
      }
      setState("done");
      track("newsletter_signup");
    } catch {
      setState("error");
    }
  };

  return (
    <section id="newsletter" className="section-bone relative pb-20 pt-4 md:pb-28">
      <div className="wrap">
        <div className="relative overflow-hidden border border-ink/15 bg-[#f2ecdf] px-6 py-12 md:px-14 md:py-16">
          <div className="techgrid absolute inset-0 opacity-30" aria-hidden="true" />
          <RotatingSeal className="absolute -end-14 -top-14 hidden h-52 w-52 text-ink/15 md:block" />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="eyebrow mb-5">{t("home.newsKicker")}</p>
              <h2 className="display whitespace-pre-line text-h2">{t("home.newsTitle")}</h2>
              <p className="lead mt-5 max-w-lg">{t("home.newsCopy")}</p>
            </div>

            <div className="lg:col-span-5">
              {state === "done" ? (
                <div className="flex items-center gap-4 border-t border-ink/25 pt-6">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-bone">
                    ✓
                  </span>
                  <p className="text-[13px] text-ink/70">{t("home.newsDone")}</p>
                </div>
              ) : state === "unavailable" ? (
                <div className="border-t border-ink/25 pt-6">
                  <p className="text-[13px] leading-relaxed text-ink/70">
                    {t("home.newsUnavailable")}
                  </p>
                  <a
                    href={socialLinks.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="-mt-2 inline-flex items-center gap-2 py-2 text-[11px] tracking-[0.12em] text-ink uppercase underline decoration-ink/25 underline-offset-4 transition hover:decoration-ink"
                  >
                    WhatsApp · <span dir="ltr">{socialLinks.whatsappLabel}</span>
                  </a>
                </div>
              ) : (
                <form onSubmit={submit} noValidate>
                  <label
                    htmlFor="newsletter-email"
                    className="mb-1 block text-[9.5px] tracking-[0.16em] text-ink/65 uppercase"
                  >
                    {t("home.newsPlaceholder")}
                  </label>
                  <div className="relative border-b border-ink/30 focus-within:border-ink">
                    <input
                      id="newsletter-email"
                      type="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (state === "error") setState("idle");
                      }}
                      placeholder="name@example.com"
                      className="w-full bg-transparent py-4 ps-16 text-left text-[15px] text-ink placeholder:text-[#6f6a60] placeholder:opacity-100 focus:outline-none"
                      aria-invalid={state === "error"}
                      aria-describedby="newsletter-status"
                      disabled={state === "sending"}
                      autoComplete="email"
                    />
                    <input
                      type="text"
                      name="company"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="pointer-events-none absolute h-0 w-0 opacity-0"
                    />
                    <button
                      type="submit"
                      disabled={state === "sending"}
                      className="absolute end-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-ink text-bone transition hover:bg-[#9a6b45] disabled:opacity-50"
                      aria-label={t("home.newsCta")}
                    >
                      {state === "sending" ? (
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border border-bone/35 border-t-bone" />
                      ) : (
                        <svg viewBox="0 0 24 24" className="h-4 w-4 rtl:rotate-180" fill="none">
                          <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <Turnstile onToken={setTurnstileToken} />
                  <p id="newsletter-status" aria-live="polite" className="min-h-[18px]">
                    {state === "error" && (
                      <span className="mt-2 block text-[11px] text-[#a04c35]">
                        {t("home.newsError")}
                      </span>
                    )}
                    {state === "sending" && (
                      <span className="mt-2 block text-[10px] tracking-[0.12em] text-ink/65 uppercase">
                        {t("home.newsSending")}
                      </span>
                    )}
                  </p>
                  <p className="mt-3 text-[10px] tracking-[0.12em] text-ink/65 uppercase">
                    {t("home.newsSmall")}
                  </p>
                  <p className="mt-1.5 text-[10px] text-ink/65">
                    <Link
                      href="/policies/privacy"
                      className="inline-block py-1.5 underline decoration-ink/20 underline-offset-3 transition hover:decoration-ink/60"
                    >
                      {t("home.newsConsent")}
                    </Link>
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
