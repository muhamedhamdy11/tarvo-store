"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { loadRecentOrders, type RecentOrder } from "@/lib/checkout-storage";
import { formatEGP } from "@/lib/format";

const DISMISS_KEY = "tarvo_recent_card_dismissed";

/** "Your latest order" strip for returning customers (device-local recents). */
export function RecentOrder() {
  const { t, lang, bi } = useLang();
  const [order, setOrder] = useState<RecentOrder | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      const list = loadRecentOrders();
      const first = list[0];
      if (!first) return;
      if (window.localStorage.getItem(`${DISMISS_KEY}:${first.id}`) === "1") return;
      setOrder(first);
      setDismissed(false);
    } catch {
      /* storage unavailable */
    }
  }, []);

  if (!order || dismissed) return null;

  const date = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(order.createdAt));

  const contact = order.phone
    ? `&phone=${encodeURIComponent(order.phone)}`
    : `&email=${encodeURIComponent(order.email)}`;

  return (
    <section className="wrap py-5">
      <div className="flex flex-wrap items-center gap-4 rounded-[3px] border border-sand/35 bg-sand/[0.06] px-5 py-4">
        <div className="min-w-0 flex-1">
          <p className="text-[9px] tracking-[0.18em] text-sand uppercase">
            {lang === "ar" ? "طلبك الأخير" : "Your latest order"}
          </p>
          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-3 text-[13px] text-bone/85">
            <span className="num font-medium tabular-nums" dir="ltr">
              {order.id}
            </span>
            <span className="text-bone/60">{date}</span>
            {order.items > 0 && (
              <span className="text-bone/60">
                {order.items} {lang === "ar" ? "قطعة" : "items"}
              </span>
            )}
            <span className="num tabular-nums text-sand">{formatEGP(order.total, lang)}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/orders?order=${encodeURIComponent(order.id)}${contact}`}
            className="btn btn-bone !px-5 !py-2.5"
          >
            <span>{lang === "ar" ? "تتبع الطلب" : "Track order"}</span>
          </Link>
          <button
            type="button"
            aria-label={t("common.close")}
            onClick={() => {
              setDismissed(true);
              try {
                window.localStorage.setItem(`${DISMISS_KEY}:${order.id}`, "1");
              } catch {
                /* ignore */
              }
            }}
            className="grid h-9 w-9 place-items-center rounded-full border border-bone/20 text-bone/60 transition hover:border-bone/60 hover:text-bone"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
      <span className="sr-only">{bi({ en: "Track your latest order", ar: "تتبع أحدث طلب" })}</span>
    </section>
  );
}
