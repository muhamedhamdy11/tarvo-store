"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { BRAND } from "@/lib/data";

function nextMonthStart(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0).getTime();
}

/** Countdown to the end of the current drop month (Africa/Cairo audience). */
export function DropCountdown() {
  const { t, lang } = useLang();
  const [target] = useState(nextMonthStart);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");

  const cells = [
    { v: pad(days), label: t("drop.days") },
    { v: pad(hours), label: t("drop.hours") },
    { v: pad(mins), label: t("drop.mins") },
    { v: pad(secs), label: t("drop.secs") },
  ];

  return (
    <section aria-label={t("drop.kicker")} className="border-b border-bone/10 bg-[#0b0b0e]">
      <div className="wrap flex flex-col items-center gap-5 py-10 text-center md:flex-row md:justify-between md:text-start">
        <div>
          <p className="text-[9.5px] tracking-[0.22em] text-sand uppercase">
            {BRAND.drop} · {t("drop.kicker")}
          </p>
          <h2 className="display mt-2 text-[clamp(1.5rem,3.5vw,2.2rem)] leading-tight">
            {t("drop.title")}
          </h2>
          <p className="mt-2 max-w-[46ch] text-[12px] leading-relaxed text-bone/45">
            {t("drop.copy")}
          </p>
        </div>
        <div className="flex items-center gap-2" dir="ltr">
          {cells.map((cell, i) => (
            <div key={cell.label} className="flex items-center gap-2">
              <div className="grid h-[68px] w-[60px] place-items-center rounded-[3px] border border-bone/15 bg-bone/[0.03]">
                <div>
                  <div className="num text-[22px] leading-none tabular-nums">{cell.v}</div>
                  <div className="mt-1 text-[8px] tracking-[0.14em] text-bone/35 uppercase">
                    {cell.label}
                  </div>
                </div>
              </div>
              {i < cells.length - 1 && (
                <span className="num text-bone/25">:</span>
              )}
            </div>
          ))}
        </div>
        <Link href="/shop" className="btn btn-bone shrink-0">
          <span>{t("drop.cta")}</span>
          <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none" aria-hidden>
            <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
      <span className="sr-only">{lang === "ar" ? "ينتهي الدروب نهاية الشهر" : "Drop ends at month end"}</span>
    </section>
  );
}
