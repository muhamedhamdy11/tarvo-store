"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import { useCatalogMeta } from "@/lib/catalog/context";
import { useLang } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { formatEGP, localizedNumber } from "@/lib/format";

const DISMISS_KEY = "tarvo_welcome_dismissed_v1";
const WELCOME_CODE = "FIRSTTIME";

export function WelcomePromo() {
  const { t, lang } = useLang();
  const { promo, applyPromo } = useCart();
  const { promos = [], settings } = useCatalogMeta();
  const { push } = useToast();
  const [dismissed, setDismissed] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  if (settings?.orderingPaused === true) return null;
  if (dismissed === null || dismissed || promo === WELCOME_CODE) return null;
  const rule = promos.find(
    (p) =>
      p.code === WELCOME_CODE &&
      p.active &&
      !(p.expiresAt && Date.parse(p.expiresAt) < Date.now()) &&
      (p.amount || p.percent)
  );
  if (!rule) return null;
  const discount = rule.amount
    ? formatEGP(rule.amount, lang)
    : `${localizedNumber(rule.percent ?? 0, lang)}%`;

  const close = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* storage unavailable */
    }
    setDismissed(true);
  };

  const apply = () => {
    const result = applyPromo(WELCOME_CODE);
    if (result === "ok") push(t("toast.promo"));
  };

  return (
    <section className="relative z-30 border-b border-sand/25 bg-[#171310]">
      <div className="wrap flex items-center justify-between gap-4 py-3">
        <p className="text-[11.5px] leading-relaxed text-bone/75">
          <span className="font-medium text-sand">
            {t("welcome.title").replace("{discount}", discount)}
          </span>
          <span className="mx-2 text-bone/55">·</span>
          {t("welcome.copy")}{" "}
          <span
            dir="ltr"
            className="num inline-block rounded border border-sand/40 px-1.5 py-0.5 text-[10px] tracking-[0.08em] text-sand"
          >
            {WELCOME_CODE}
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={apply}
            className="inline-block py-2 text-[10px] tracking-[0.14em] text-sand uppercase underline underline-offset-4 transition hover:text-bone"
          >
            {t("welcome.apply")}
          </button>
          <button
            type="button"
            onClick={close}
            aria-label={t("welcome.close")}
            className="grid h-7 w-7 place-items-center rounded-full border border-bone/15 text-bone/70 transition hover:border-bone/40 hover:text-bone"
          >
            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" aria-hidden>
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
