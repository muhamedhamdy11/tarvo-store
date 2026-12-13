"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { Mark } from "@/components/Logo";

export default function NotFound() {
  const { t } = useLang();

  return (
    <section className="relative flex min-h-[86vh] flex-col items-center justify-center overflow-hidden pb-20 pt-32 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute start-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.14] blur-[100px] rtl:translate-x-1/2"
        style={{ background: "radial-gradient(circle, #c9ad8b 0%, transparent 65%)" }}
      />
      <div className="wrap relative">
        <span className="num text-[10px] tracking-[0.32em] text-bone/30">404 — TARVO</span>
        <Mark className="mx-auto mt-8 h-16 w-16 text-sand/80" />
        <h1 className="display mt-7 whitespace-pre-line text-[clamp(2.4rem,7vw,5rem)]">
          {t("notfound.title")}
        </h1>
        <p className="mx-auto mt-5 max-w-sm text-[13px] leading-relaxed text-bone/45">
          {t("notfound.copy")}
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn btn-bone">
            <span>{t("notfound.cta")}</span>
          </Link>
          <Link href="/shop" className="btn btn-outline">
            <span>{t("home.cta")}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
