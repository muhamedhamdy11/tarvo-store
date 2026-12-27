"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import { formatEGP, localizedNumber } from "@/lib/format";
import type { OrderStatus } from "@/lib/orders/types";

type Row = {
  id: string;
  customer: { first: string; last: string; phone: string; email: string; governorate: string };
  createdAt: string;
  payment: string;
  total: number;
  status: OrderStatus;
  itemsCount: number;
  risk?: { level: "watch" | "high"; flags: string[] };
  returnInfo?: { reason: string };
};

const L = {
  ar: {
    search: "دوّر برقم الأوردر أو الاسم أو الموبايل أو الإيميل…",
    all: "الكل",
    noResults: "مفيش نتايج مطابقة للبحث ده.",
    empty: "مفيش طلبات لسه.",
    emptyCopy: "اعمل طلب تجريبي من المتجر وهيتسجل هنا.",
  },
  en: {
    search: "Search by order number, name, phone or email…",
    all: "All",
    noResults: "No orders match this search.",
    empty: "No orders yet.",
    emptyCopy: "Place a test order from the shop and it will appear here.",
  },
} as const;

const STATUSES: OrderStatus[] = [
  "new",
  "packed",
  "shipped",
  "in_transit",
  "delivered",
  "returned",
  "cancelled",
];

export function OrdersTable({ orders, lang }: { orders: Row[]; lang: AdminLang }) {
  const c = ADMIN_COPY[lang];
  const l = L[lang];
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | OrderStatus>("all");

  const counts = useMemo(() => {
    const m: Record<string, number> = { all: orders.length };
    for (const o of orders) m[o.status] = (m[o.status] ?? 0) + 1;
    return m;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (!q) return true;
      const hay = [
        o.id,
        `${o.customer.first} ${o.customer.last}`,
        o.customer.phone,
        o.customer.email,
        o.customer.governorate,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, query, status]);

  const dateLabel = (value: string) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
      day: "2-digit",
      month: "short",
      timeZone: "Africa/Cairo",
    }).format(new Date(value));

  if (orders.length === 0) {
    return (
      <div className="mt-14 flex min-h-[240px] flex-col items-center justify-center border border-dashed border-bone/12 px-8 text-center">
        <span aria-hidden className="font-brand text-[30px] text-bone/30">TARVO</span>
        <p className="mt-4 text-[13px] text-bone/70">{l.empty}</p>
        <p className="mt-1 text-[11px] text-bone/70">{l.emptyCopy}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mt-8 flex flex-col gap-4">
        <input
          className="field max-w-xl"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={l.search}
          aria-label={l.search}
          autoComplete="off"
        />
        <div className="flex flex-wrap gap-2">
          {(["all", ...STATUSES] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              aria-pressed={status === s}
              className={`rounded-full px-4 py-2 text-[10px] tracking-[0.1em] uppercase transition ${
                status === s
                  ? "bg-bone text-ink"
                  : "border border-bone/20 text-bone/60 hover:border-bone hover:text-bone"
              }`}
            >
              {s === "all" ? l.all : c.statusLabels[s]} ({counts[s] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-10 text-[12px] text-bone/65">{l.noResults}</p>
      ) : (
        <div className="mt-6 border-t border-bone/12">
          <div className="hidden grid-cols-[120px_1fr_150px_110px_130px_72px] gap-4 border-b border-bone/10 py-3 text-[8.5px] tracking-[0.16em] text-bone/55 uppercase md:grid">
            <span>{c.order}</span>
            <span>{c.customer}</span>
            <span>{c.date}</span>
            <span>{c.payment}</span>
            <span>{c.total}</span>
            <span />
          </div>
          <ul>
            {filtered.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-bone/10 py-4 transition hover:bg-bone/[0.02] md:grid-cols-[120px_1fr_150px_110px_130px_72px] md:py-3.5"
                >
                  <span className="num text-[11px] tabular-nums text-sand">
                    <span className="inline-flex items-center gap-1.5">
                      {order.risk && (
                        <span
                          title={
                            order.risk.level === "high"
                              ? lang === "ar"
                                ? "خطر عالي — راجع الطلب قبل الشحن"
                                : "High risk — review before shipping"
                              : lang === "ar"
                                ? "راجع الطلب"
                                : "Check order"
                          }
                          className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                            order.risk.level === "high" ? "bg-[#e0a08c]" : "bg-sand"
                          }`}
                        />
                      )}
                      {order.id}
                    </span>
                  </span>
                  <span className="min-w-0 md:order-none">
                    <span className="block truncate text-[12.5px] text-bone/80">
                      {order.customer.first} {order.customer.last}
                    </span>
                    <span className="block truncate text-[10px] text-bone/55">
                      {order.customer.governorate} · {localizedNumber(order.itemsCount, lang)}{" "}
                      {c.items.toLowerCase()}
                      {order.risk
                        ? ` · ${localizedNumber(order.risk.flags.length, lang)} ${
                            lang === "ar" ? "تنبيه" : "flag(s)"
                          }`
                        : ""}
                    </span>
                  </span>
                  <span className="num hidden text-[10.5px] tabular-nums text-bone/65 md:block">
                    {dateLabel(order.createdAt)}
                  </span>
                  <span className="hidden text-[9px] tracking-[0.1em] text-bone/65 uppercase md:block">
                    {c.paymentLabels[order.payment as keyof typeof c.paymentLabels] ??
                      order.payment}
                  </span>
                  <span className="num text-end text-[12px] tabular-nums text-bone/85 md:text-start">
                    {formatEGP(order.total, lang)}
                  </span>
                  <span className="text-end md:text-start">
                    <span
                      className={`inline-block rounded-full border px-2 py-1 text-[8px] tracking-[0.1em] uppercase ${
                        order.status === "cancelled"
                          ? "border-bone/15 text-bone/55"
                          : order.status === "returned"
                            ? "border-[#e0a08c]/40 text-[#e0a08c]"
                            : order.status === "delivered" ||
                                order.status === "shipped" ||
                                order.status === "in_transit"
                              ? "border-sand/35 text-sand"
                              : "border-bone/20 text-bone/60"
                      }`}
                    >
                      {c.statusLabels[order.status]}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
