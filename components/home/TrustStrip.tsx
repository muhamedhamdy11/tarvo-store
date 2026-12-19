"use client";

import { Wordmark } from "../Logo";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";
import { manualWallet } from "@/lib/manual-wallet";

function Icon({ name }: { name: "delivery" | "payment" | "support" | "returns" }) {
  if (name === "delivery") {
    return (
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" aria-hidden="true">
        <path d="M3 8h14v14H3zM17 13h6l5 5v4h-11z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="9" cy="24" r="2.4" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="24" cy="24" r="2.4" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  if (name === "payment") {
    return (
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" aria-hidden="true">
        <path d="M16 4 26 8v7c0 6-4 10.5-10 13-6-2.5-10-7-10-13V8l10-4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="m11 15.5 3.2 3.2 6.4-6.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "support") {
    return (
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" aria-hidden="true">
        <path d="M6 18v-3a10 10 0 0 1 20 0v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="4" y="17" width="5" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
        <rect x="23" y="17" width="5" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M25.5 25v1.5a3 3 0 0 1-3 3H18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" aria-hidden="true">
      <path d="M5 12a11 11 0 1 1 1.6 8.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M5 5v7h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TrustStrip() {
  const { t, lang } = useLang();
  const { settings, payment } = useCatalogMeta();
  const online = payment?.onlineWallet === true;
  const manual = manualWallet(settings).active;
  const paymentTitle = online
    ? lang === "ar"
      ? "كاش أو محفظة إلكترونية"
      : "Cash or mobile wallet"
    : lang === "ar"
      ? "الدفع عند الاستلام"
      : "Cash on delivery";
  const paymentCopy = online
    ? lang === "ar"
      ? "ادفع للمندوب كاش أو بالمحفظة وقت الطلب"
      : "Pay the courier in cash, or by wallet at checkout"
    : manual
      ? lang === "ar"
        ? "أو حوّل على محفظة اتصالات كاش — بنراجع التحويل يدويًا"
        : "Or transfer by Etisalat Cash — verified by hand"
      : t("trust.paymentc");
  const items: Array<{
    icon: "delivery" | "payment" | "support" | "returns";
    title: Parameters<typeof t>[0];
    copy: Parameters<typeof t>[0];
    customTitle?: string;
    customCopy?: string;
  }> = [
    { icon: "delivery", title: "trust.delivery", copy: "trust.deliveryc" },
    {
      icon: "payment",
      title: "trust.payment",
      copy: "trust.paymentc",
      customTitle: paymentTitle,
      customCopy: paymentCopy,
    },
    { icon: "support", title: "trust.support", copy: "trust.supportc" },
    { icon: "returns", title: "trust.returns", copy: "trust.returnsc" },
  ];

  return (
    <section className="border-t border-bone/10 bg-ink text-bone">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-8 py-10 md:grid-cols-[1fr_1fr_auto_1fr_1fr] md:items-center md:gap-8 md:py-11">
        {items.slice(0, 2).map((item) => (
          <div key={item.title} className="flex items-center gap-3.5">
            <span className="shrink-0 text-sand/80">
              <Icon name={item.icon} />
            </span>
            <div>
              <p className="text-[12px] font-semibold leading-tight text-bone/90">{item.customTitle ?? t(item.title)}</p>
              <p className="mt-1 text-[10px] leading-snug text-bone/65">{item.customCopy ?? t(item.copy)}</p>
            </div>
          </div>
        ))}

        <div className="order-first col-span-2 flex items-center justify-center md:order-none md:col-span-1 md:px-5">
          <Wordmark className="text-[22px] text-bone md:text-[26px]" />
        </div>

        {items.slice(2).map((item) => (
          <div key={item.title} className="flex items-center gap-3.5">
            <span className="shrink-0 text-sand/80">
              <Icon name={item.icon} />
            </span>
            <div>
              <p className="text-[12px] font-semibold leading-tight text-bone/90">{item.customTitle ?? t(item.title)}</p>
              <p className="mt-1 text-[10px] leading-snug text-bone/65">{item.customCopy ?? t(item.copy)}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
