"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { formatEGP, cx, itemCount, localizedNumber } from "@/lib/format";
import { resolveSocialLinks, availableSize } from "@/lib/data";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { deliveryEstimate } from "@/lib/delivery";
import {
  clearRecentOrders,
  loadDetails,
  loadRecentOrders,
  type RecentOrder,
} from "@/lib/checkout-storage";
import type { PublicOrder } from "@/lib/orders/types";
import { PrintButton } from "../admin/PrintButton";
import { variantSku } from "@/lib/sku";
import { ProductVisual } from "../ProductVisual";
import { toWesternDigits } from "@/lib/digits";

function normalizeTypedId(raw: string) {
  return toWesternDigits(raw)
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

const STATUS_KEYS = [
  "new",
  "packed",
  "shipped",
  "in_transit",
  "delivered",
  "returned",
  "cancelled",
] as const;

type StatusKey = (typeof STATUS_KEYS)[number];

const STATUS_LABELS: Record<StatusKey, string> = {
  new: "track.status.new",
  packed: "track.status.packed",
  shipped: "track.status.shipped",
  in_transit: "track.status.in_transit",
  delivered: "track.status.delivered",
  returned: "track.status.returned",
  cancelled: "track.status.cancelled",
};

export function OrderLookup() {
  const { t, lang, bi } = useLang();
  const products = useCatalog();
  const { promos = [], settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);
  const activePromo = (p: (typeof promos)[number]) =>
    p.active &&
    !(p.expiresAt && Date.parse(p.expiresAt) < Date.now()) &&
    Boolean(p.amount || p.percent);
  const nextPromo =
    promos.find((p) => p.code === "TARVO10" && activePromo(p)) ??
    promos.find(
      (p) => p.code !== "FIRSTTIME" && p.code !== "SET15" && activePromo(p)
    );
  const byId = (id: string) => products.find((p) => p.id === id);
  const { add, setOpen } = useCart();
  const { push } = useToast();
  const router = useRouter();
  const [orderId, setOrderId] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [recent, setRecent] = useState<RecentOrder[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);
  const [exOpen, setExOpen] = useState(false);
  const [exItemId, setExItemId] = useState("");
  const [exSize, setExSize] = useState("");
  const [exReason, setExReason] = useState<"small" | "large" | "other">("small");
  const [exKind, setExKind] = useState<"exchange" | "return">("exchange");
  const [exBusy, setExBusy] = useState(false);
  const [exSent, setExSent] = useState(false);
  const [exError, setExError] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("order")?.toUpperCase() || "";
    const preset = params.get("email") || params.get("phone") || "";
    const recents = loadRecentOrders();
    setRecent(recents);
    if (fromUrl) setOrderId(fromUrl);
    const saved = loadDetails();
    const match = fromUrl
      ? recents.find((r) => r.id === fromUrl)
      : undefined;
    const autoIdentifier = preset || match?.phone || match?.email || "";
    if (preset) {
      setIdentifier(preset);
    } else if (fromUrl && match) {
      setIdentifier(autoIdentifier);
    } else if (saved?.phone || saved?.email) {
      setIdentifier(saved.phone || saved.email || "");
    }
    if (fromUrl && autoIdentifier) void find(fromUrl, autoIdentifier);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const find = async (nextOrder = orderId, nextIdentifier = identifier) => {
    const ident = nextIdentifier.trim();
    const isEmail = ident.includes("@");
    setBusy(true);
    setError("");
    setOrder(null);
    setOrderId(normalizeTypedId(nextOrder));
    setIdentifier(nextIdentifier);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEmail
            ? { order: nextOrder, email: ident }
            : { order: nextOrder, phone: ident }
        ),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(t("track.notFound"));
        setBusy(false);
        return;
      }
      setOrder(data.order as PublicOrder);
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch {
      setError(t("track.error"));
    }
    setBusy(false);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    void find();
  };

  const reorder = () => {
    if (!order) return;
    let added = 0;
    for (const item of order.items) {
      const product = byId(item.id);
      if (!product) continue;
      const color =
        product.colors.find((c) => c.hex === item.hex) ||
        product.colors.find((c) => c.name.en === item.color.en) ||
        product.colors[0];
      add(
        product.id,
        product.sizes.includes(item.size) ? item.size : product.sizes[0],
        color.name.en,
        item.qty
      );
      added += 1;
    }
    if (added === 0) {
      push(bi({ en: "Those pieces are no longer available.", ar: "هذه القطع لم تعد متوفرة." }));
      return;
    }
    setOpen(false);
    push(t("toast.added"));
    router.push("/checkout");
  };

  const copyNumber = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.id);
      push(t("toast.copied"));
    } catch {
      /* clipboard unavailable */
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      push(t("toast.copied"));
    } catch {
      /* clipboard unavailable */
    }
  };

  useEffect(() => {
    setExOpen(false);
    setExSent(false);
    setExError("");
    setExKind("exchange");
    if (!order) return;
    const first = order.items[0];
    if (!first) return;
    setExItemId(first.id);
    const product = byId(first.id);
    setExSize(product ? availableSize(product) : first.size);
  }, [order]);

  const submitExchange = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!order || exBusy) return;
    setExBusy(true);
    setExError("");
    try {
      const res = await fetch("/api/orders/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order: order.id,
          email: order.customer.email,
          itemId: exItemId,
          kind: exKind,
          ...(exKind === "exchange" ? { wantedSize: exSize } : {}),
          reason: exReason,
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (res.ok && data?.ok) {
        setExSent(true);
      } else {
        setExError(t("exchange.error"));
      }
    } catch {
      setExError(t("exchange.error"));
    }
    setExBusy(false);
  };

  const status: StatusKey = order ? (order.status as StatusKey) : "new";
  const fmtDate = (iso?: string) =>
    iso
      ? new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Africa/Cairo",
        }).format(new Date(iso))
      : "";
  const placed = order ? fmtDate(order.createdAt) : "";
  const updatedLabel = order ? fmtDate(order.updatedAt) : "";
  const stepAt = (key: string) => {
    if (!order) return "";
    const hist = order.statusHistory?.filter((e) => e.status === key);
    if (hist && hist.length > 0) return fmtDate(hist[hist.length - 1].at);
    if (key === order.status) return fmtDate(order.updatedAt || order.createdAt);
    if (key === "new") return fmtDate(order.createdAt);
    return "";
  };

  // "card" and "express" only appear on orders placed before they were retired.
  const paymentLabel = order
    ? order.payment === "cod"
      ? t("checkout.codTab")
      : order.payment === "wallet"
        ? `${t("checkout.wallet")}${
            order.paymentStatus === "paid"
              ? ` — ${t("track.payPaid")}`
              : order.paymentStatus === "pending"
                ? ` — ${t("track.payPending")}`
                : ""
          }`
        : bi({ en: "Card (older order)", ar: "كارت (طلب أقدم)" })
    : "";

  const timeline = [
    { key: "new", descKey: "track.step.new" },
    { key: "packed", descKey: "track.step.packed" },
    { key: "shipped", descKey: "track.step.shipped" },
    { key: "in_transit", descKey: "track.step.in_transit" },
    { key: "delivered", descKey: "track.step.delivered" },
  ] as const;
  const activeIndex = order
    ? Math.max(0, timeline.findIndex((step) => step.key === order.status))
    : 0;
  // Cancelled and returned orders stop the progress timeline and show the
  // closing message for their own status instead.
  const cancelled = order?.status === "cancelled" || order?.status === "returned";
  const estimate = order
    ? deliveryEstimate(order.delivery, order.customer.governorate, lang, new Date(order.createdAt))
        .label
    : "";
  const helpUrl = order
    ? `${socialLinks.whatsappUrl}?text=${encodeURIComponent(
        lang === "ar"
          ? `مرحبًا TARVO، أحتاج مساعدة بشأن الطلب ${order.id}.`
          : `Hi TARVO, I need help with order ${order.id}.`
      )}`
    : socialLinks.whatsappUrl;

  return (
    <>
      <p className="eyebrow">
        <span className="dot-live" />
        {t("track.kicker")}
      </p>
      <h1 className="display mt-5 text-[clamp(2.4rem,6vw,4.6rem)]">
        <span className="block">{t("track.title1")}</span>
        <span className="display-italic block text-sand">
          {t("track.title2")}
        </span>
      </h1>

      <div className="mt-12 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
      <form onSubmit={submit} className="self-start">
        <p className="max-w-md text-[13px] leading-relaxed text-bone/70">
          {t("track.copy")}
        </p>

        {recent.length > 0 && (
          <div className="mt-8 border border-sand/25 bg-sand/[0.04] p-4">
            <div className="flex items-center justify-between gap-4">
              <p className="field-label !mb-0">{t("track.recent")}</p>
              {confirmClear ? (
                <span className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearRecentOrders();
                      setRecent([]);
                      setConfirmClear(false);
                    }}
                    className="rounded-full bg-bone px-2.5 py-1 text-[9px] tracking-[0.12em] text-ink uppercase"
                  >
                    {lang === "ar" ? "أيوه امسح" : "Yes, clear"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="py-1 text-[9px] tracking-[0.12em] text-bone/60 uppercase underline underline-offset-4"
                  >
                    {lang === "ar" ? "سيبها" : "Keep"}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="-my-2 shrink-0 py-2 text-[9px] tracking-[0.12em] text-bone/60 uppercase underline underline-offset-4 transition hover:text-bone"
                >
                  {t("track.clear")}
                </button>
              )}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-bone/70">
              {t("track.recentHint")}
            </p>
            <ul className="mt-3 divide-y divide-bone/8">
              {recent.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => void find(entry.id, entry.phone || entry.email)}
                    className="group flex w-full items-center justify-between gap-4 py-3 text-start"
                  >
                    <span className="min-w-0">
                      <span className="num block text-[11px] tabular-nums tracking-[0.05em] text-bone/70 transition group-hover:text-sand">
                        {entry.id}
                      </span>
                      <span className="mt-0.5 block text-[9.5px] text-bone/55">
                        {new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
                          day: "numeric",
                          month: "short",
                          timeZone: "Africa/Cairo",
                        }).format(new Date(entry.createdAt))}
                        {" · "}
                        {itemCount(entry.items, lang)}
                      </span>
                    </span>
                    <span className="num shrink-0 text-[10.5px] tabular-nums text-bone/70">
                      {formatEGP(entry.total, lang)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 grid gap-6">
          <div>
            <label htmlFor="order-id" className="field-label">
              {t("track.order")}
            </label>
            <input
              id="order-id"
              className="field"
              value={orderId}
              onChange={(e) => setOrderId(normalizeTypedId(e.target.value))}
              placeholder="TRV-XXXXXXX"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div>
            <label htmlFor="order-identifier" className="field-label">
              {t("track.phoneOrEmail")}
            </label>
            <input
              id="order-identifier"
              className="field"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="01xxxxxxxxx"
              autoComplete="tel"
              spellCheck={false}
            />
            <p className="mt-2 text-[10px] text-bone/60">
              {t("track.identifierHint")}
            </p>
          </div>
        </div>

        {error && (
          <p className="mt-5 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] text-[#e0a08c]">
            {error}
          </p>
        )}

        {!busy && (!orderId.trim() || !identifier.trim()) && (
          <p className="mt-6 text-[11px] text-bone/60">
            {t("track.needBoth")}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !orderId.trim() || !identifier.trim()}
          className="btn btn-bone mt-8 min-w-[190px]"
        >
          <span>{busy ? t("track.finding") : t("track.submit")}</span>
          <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
            <path
              d="M5 12h14m-6-6 6 6-6 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <p className="mt-6 text-[11px] leading-relaxed text-bone/60">
          {t("track.help")}{" "}
          <a
            href={socialLinks.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="text-bone/60 underline underline-offset-4 transition hover:text-bone"
          >
            {t("track.whatsapp")}
          </a>
        </p>

      </form>

      <div>
        {!order ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center border border-dashed border-bone/12 px-8 text-center">
            <p className="mt-4 max-w-[30ch] text-[11.5px] leading-relaxed text-bone/70">
              {t("track.emptyOrder")}
            </p>
          </div>
        ) : (
          <div ref={resultRef} className="scroll-mt-[132px] border border-bone/12 bg-[#0b0b0e]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bone/10 px-5 py-4 md:px-6">
              <div>
                <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
                  {t("track.result")}
                </p>
                <p className="num mt-1 text-[13px] tabular-nums tracking-[0.06em] text-sand">
                  {order.id}
                </p>
              </div>
              <span className="flex items-center gap-3">
                <span
                  className={`rounded-full border px-3 py-1.5 text-[9px] tracking-[0.14em] uppercase ${
                    order.status === "returned" || order.status === "cancelled"
                      ? "border-[#c17a63]/40 text-[#c17a63]"
                      : "border-sand/35 text-sand"
                  }`}
                >
                  {t(STATUS_LABELS[status] as Parameters<typeof t>[0])}
                </span>
                <PrintButton label={lang === "ar" ? "طباعة الإيصال" : "Print receipt"} />
              </span>
            </div>

            <div className="px-5 py-4 text-[10.5px] text-bone/65 md:px-6">
              {t("track.placed")} · {placed}
              {!cancelled && (
                <>
                  {" · "}
                  {t("track.updatedAt")} · {updatedLabel}
                </>
              )}
            </div>

            <div className="border-t border-bone/10 px-5 py-5 md:px-6">
              <h2 className="display text-[clamp(1.35rem,3vw,1.8rem)] leading-snug">
                {t(`track.headline.${status}` as Parameters<typeof t>[0])}
              </h2>
              <p className="mt-2 max-w-[52ch] text-[12px] leading-relaxed text-bone/55">
                {t(`track.next.${status}` as Parameters<typeof t>[0])}
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {!cancelled && order.status !== "delivered" && (
                  <button
                    type="button"
                    onClick={() => void find(order.id, identifier)}
                    disabled={busy}
                    className="btn btn-outline min-w-[150px]"
                  >
                    <span>{busy ? t("track.finding") : t("track.refresh")}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={copyNumber}
                  className="btn btn-outline min-w-[150px]"
                >
                  <span>{t("track.copyNumber")}</span>
                </button>
                <a
                  href={helpUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline min-w-[150px]"
                >
                  <span>{t("track.whatsapp")}</span>
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn btn-outline min-w-[150px]"
                >
                  <span>{t("track.print")}</span>
                </button>
              </div>
            </div>

            <div className="border-t border-bone/10 px-5 py-5 md:px-6">
              <p className="mb-5 text-[9px] tracking-[0.16em] text-bone/55 uppercase">
                {t("track.timeline")}
              </p>
              {cancelled ? (
                <p className="text-[12px] leading-relaxed text-[#c17a63]">
                  {t(`track.next.${order!.status}` as Parameters<typeof t>[0])}
                </p>
              ) : (
                <ol className="relative space-y-5">
                  <span
                    aria-hidden
                    className="absolute bottom-2 start-[5px] top-2 w-px bg-bone/12"
                  />
                  {timeline.map((step, index) => {
                    const reached = index <= activeIndex;
                    const current = index === activeIndex;
                    const at = stepAt(step.key);
                    return (
                      <li key={step.key} className="relative flex gap-4">
                        <span
                          className={cx(
                            "relative z-10 mt-1 h-[11px] w-[11px] shrink-0 rounded-full border transition-colors",
                            reached
                              ? "border-sand bg-sand"
                              : "border-bone/25 bg-[#0b0b0e]",
                            current && "ring-4 ring-sand/15"
                          )}
                        />
                        <div className="min-w-0">
                          <p
                            className={cx(
                              "text-[12px] leading-snug",
                              current
                                ? "text-sand"
                                : reached
                                  ? "text-bone/75"
                                  : "text-bone/60"
                            )}
                          >
                            {t(step.descKey as Parameters<typeof t>[0])}
                          </p>
                          {at ? (
                            <p className="mt-0.5 text-[10px] text-bone/60">{at}</p>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {order.shipment &&
              (order.shipment.carrier || order.shipment.trackingNumber) &&
              !cancelled && (
                <div className="border-t border-bone/10 px-5 py-4 md:px-6">
                  <p className="mb-3 text-[9px] tracking-[0.16em] text-bone/55 uppercase">
                    {t("track.shipment")}
                  </p>
                  {order.shipment.carrier && (
                    <p className="text-[12px] text-bone/70">
                      <span className="text-bone/60">{t("track.carrier")}: </span>
                      {order.shipment.carrier}
                    </p>
                  )}
                  {order.shipment.trackingNumber && (
                    <p className="mt-1 text-[12px] text-bone/70">
                      <span className="text-bone/60">
                        {t("track.trackingNumber")}:{" "}
                      </span>
                      <span className="num tabular-nums">
                        {order.shipment.trackingNumber}
                      </span>
                    </p>
                  )}
                  {order.shipment.trackingUrl &&
                    /^https?:\/\//i.test(order.shipment.trackingUrl) && (
                      <a
                        href={order.shipment.trackingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline mt-3 min-w-[170px]"
                      >
                        <span>{t("track.trackLink")}</span>
                      </a>
                    )}
                </div>
              )}

            {order.status === "delivered" && (
              <div className="border-t border-bone/10 px-5 py-5 md:px-6">
                <p className="text-[9px] tracking-[0.16em] text-bone/55 uppercase">
                  {t("track.careTitle")}
                </p>
                <p className="mt-2 max-w-[56ch] text-[12px] leading-relaxed text-bone/60">
                  {t("track.careText")}
                </p>
                <p className="mt-2 max-w-[56ch] text-[12px] leading-relaxed text-bone/70">
                  {t("track.repairText")}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {nextPromo && (
                    <button
                      type="button"
                      onClick={() => void copyCode(nextPromo.code)}
                      className="btn btn-outline min-w-[190px]"
                    >
                      <span>
                        {t("track.nextCode")
                          .replace("{code}", nextPromo.code)
                          .replace(
                            "{discount}",
                            nextPromo.amount
                              ? formatEGP(nextPromo.amount, lang)
                              : `${localizedNumber(nextPromo.percent ?? 0, lang)}%`
                          )}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      order.items.forEach((it) => add(it.id, it.size, it.color.en, it.qty));
                      push(t("toast.added"));
                      setOpen(true);
                    }}
                    className="btn btn-outline min-w-[170px]"
                  >
                    <span>{lang === "ar" ? "اطلب القطع دي تاني" : "Reorder these pieces"}</span>
                  </button>
                  {order.items[0] && (
                    <Link
                      href={`/product/${order.items[0].slug}#reviews`}
                      className="btn btn-outline min-w-[160px]"
                    >
                      <span>{t("track.reviewPiece")}</span>
                    </Link>
                  )}
                </div>
              </div>
            )}

            <ul className="border-t border-bone/10 px-5 md:px-6">
              {order.items.map((item, index) => {
                const product = byId(item.id);
                return (
                  <li
                    key={`${item.id}-${item.size}-${index}`}
                    className="flex items-center gap-3 py-3"
                  >
                    <div
                      className="relative h-[54px] w-[42px] shrink-0 overflow-hidden rounded-[2px]"
                      style={{ background: item.hex }}
                    >
                      {product && (
                        <ProductVisual
                          product={product}
                          color={item.hex}
                          showMeta={false}
                          className="h-full w-full"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="display truncate text-[13px]">
                        {bi(item.name)}
                      </p>
                      <p className="text-[9px] tracking-[0.08em] text-bone/60 uppercase">
                        {item.size} · {bi(item.color)}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="num text-[10.5px] tabular-nums text-bone/70">
                        ×{item.qty}
                      </p>
                      <p className="num text-[10px] tabular-nums text-bone/60">
                        {formatEGP(item.price * item.qty, lang)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="space-y-1.5 border-t border-bone/10 px-5 py-4 text-[11px] text-bone/55 md:px-6">
              <div className="flex justify-between">
                <span>{t("common.subtotal")}</span>
                <span className="num tabular-nums text-bone/80">
                  {formatEGP(order.subtotal, lang)}
                </span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-sand">
                  <span>{t("common.discount")}</span>
                  <span className="num tabular-nums">
                    −{formatEGP(order.discount, lang)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>{t("common.shipping")}</span>
                <span className="num tabular-nums">
                  {order.deliveryFee === 0
                    ? t("common.free")
                    : formatEGP(order.deliveryFee, lang)}
                </span>
              </div>
              {order.codFee > 0 && (
                <div className="flex justify-between">
                  <span>{t("checkout.cod")}</span>
                  <span className="num tabular-nums">
                    {formatEGP(order.codFee, lang)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-baseline justify-between border-t border-bone/15 px-5 py-4 md:px-6">
              <span className="text-[10px] tracking-[0.18em] uppercase">
                {t("common.total")}
              </span>
              <span className="num text-[22px] tabular-nums">
                {formatEGP(order.total, lang)}
              </span>
            </div>

            <div className="grid gap-4 border-t border-bone/10 px-5 py-4 text-[11px] leading-relaxed text-bone/70 md:grid-cols-2 md:px-6">
              <div>
                <p className="mb-1 text-[9px] tracking-[0.16em] text-bone/55 uppercase">
                  {t("track.shippingTo")}
                </p>
                <p className="text-bone/65">
                  {order.customer.first} {order.customer.last}
                  <br />
                  {order.customer.address}, {order.customer.city},{" "}
                  {order.customer.governorate}
                  {order.customer.postal ? ` ${order.customer.postal}` : ""}
                  <br />
                  {order.customer.phone}
                </p>
              </div>
              <div className="space-y-2">
                <p>
                  <span className="text-bone/55">{t("track.payment")}: </span>
                  {paymentLabel}
                </p>
                <p>
                  <span className="text-bone/55">{t("track.delivery")}: </span>
                  {order.delivery === "express"
                    ? bi({ en: "Express delivery (older order)", ar: "توصيل سريع (طلب أقدم)" })
                    : t("checkout.standard")}
                </p>
                {!cancelled && order.status !== "delivered" && (
                  <p>
                    <span className="text-bone/55">{t("track.estimate")}: </span>
                    <span className="text-bone/65">{estimate}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-bone/10 px-5 py-4 md:px-6">
              <button type="button" onClick={reorder} className="btn btn-outline w-full">
                <span>{t("track.reorder")}</span>
                <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
                  <path
                    d="M5 12h14m-6-6 6 6-6 6"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {!cancelled && (
              <div className="border-t border-bone/10 px-5 py-4 md:px-6">
                {!exOpen && !exSent ? (
                  <button
                    type="button"
                    onClick={() => setExOpen(true)}
                    className="inline-block py-1.5 text-[10px] tracking-[0.16em] text-bone/60 uppercase underline underline-offset-4 transition hover:text-bone"
                  >
                    {t("exchange.title")}
                  </button>
                ) : exSent ? (
                  <p className="text-[11px] text-sand">{t("exchange.sent")}</p>
                ) : (
                  <form onSubmit={submitExchange} className="grid gap-4">
                    <div>
                      <p className="text-[11px] font-medium text-bone/80">
                        {t("exchange.title")}
                      </p>
                      <p className="mt-1 text-[10.5px] leading-relaxed text-bone/65">
                        {exKind === "return" ? t("exchange.returnCopy") : t("exchange.copy")}
                      </p>
                      <p className="mt-2 text-[10px] leading-relaxed text-bone/55">
                        {bi({
                          en: "Within 14 days of delivery · first exchange free · later exchanges 75 EGP · faulty or wrong pieces on us.",
                          ar: "خلال 14 يوم من الاستلام · أول استبدال مجاني · الاستبدال اللي بعده 75 ج.م · القطعة المعيبة أو الغلط علينا.",
                        })}
                      </p>
                    </div>
                    <div>
                      <label htmlFor="ex-kind" className="field-label">
                        {t("exchange.kind")}
                      </label>
                      <select
                        id="ex-kind"
                        className="field"
                        value={exKind}
                        onChange={(e) => setExKind(e.target.value as "exchange" | "return")}
                      >
                        <option value="exchange">{t("exchange.kindExchange")}</option>
                        <option value="return">{t("exchange.kindReturn")}</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ex-item" className="field-label">
                        {t("exchange.item")}
                      </label>
                      <select
                        id="ex-item"
                        className="field"
                        value={exItemId}
                        onChange={(e) => {
                          setExItemId(e.target.value);
                          const p = byId(e.target.value);
                          if (p) setExSize(availableSize(p));
                        }}
                      >
                        {order.items.map((item, index) => (
                          <option key={`${item.id}-${index}`} value={item.id}>
                            {bi(item.name)} — {item.size} · {bi(item.color)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div
                      className={`grid gap-4 ${
                        exKind === "exchange" ? "sm:grid-cols-2" : ""
                      }`}
                    >
                      {exKind === "exchange" && (
                        <div>
                          <label htmlFor="ex-size" className="field-label">
                            {t("exchange.wantSize")}
                          </label>
                          <select
                            id="ex-size"
                            className="field"
                            value={exSize}
                            onChange={(e) => setExSize(e.target.value)}
                          >
                            {(byId(exItemId)?.sizes ?? []).map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div>
                        <label htmlFor="ex-reason" className="field-label">
                          {t("exchange.reason")}
                        </label>
                        <select
                          id="ex-reason"
                          className="field"
                          value={exReason}
                          onChange={(e) =>
                            setExReason(e.target.value as "small" | "large" | "other")
                          }
                        >
                          <option value="small">{t("exchange.reasonSmall")}</option>
                          <option value="large">{t("exchange.reasonLarge")}</option>
                          <option value="other">{t("exchange.reasonOther")}</option>
                        </select>
                      </div>
                    </div>
                    {exError && (
                      <p className="rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11px] text-[#e0a08c]">
                        {exError}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={exBusy || !exItemId || (exKind === "exchange" && !exSize)}
                      className="btn btn-outline w-full"
                    >
                      <span>
                        {exBusy ? t("exchange.sending") : t("exchange.submit")}
                      </span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {order.paymentStatus === "demo" && (
              <p className="border-t border-bone/10 px-5 py-3 text-[10px] text-bone/55 md:px-6">
                {t("track.demo")}
              </p>
            )}

            <div
              className="print-area hidden print:block"
              dir={lang === "ar" ? "rtl" : "ltr"}
              style={{
                color: "#111111",
                background: "#ffffff",
                fontFamily: "'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif",
                fontSize: 13,
                lineHeight: 1.7,
                padding: 4,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 16,
                  borderBottom: "2.5px solid #111111",
                  paddingBottom: 12,
                  marginBottom: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: 6 }}>TARVO</div>
                  <div style={{ fontSize: 10.5, color: "#555555", marginTop: 2 }}>
                    {lang === "ar" ? "ملابس كل يوم — القاهرة، مصر" : "Everyday clothing — Cairo, Egypt"}
                  </div>
                  <div dir="ltr" style={{ fontSize: 10.5, color: "#555555" }}>
                    tarvo.eg@gmail.com
                  </div>
                </div>
                <div style={{ textAlign: lang === "ar" ? "left" : "right" }}>
                  <div style={{ fontSize: 10, letterSpacing: 2, color: "#777777", textTransform: "uppercase" }}>
                    {t("track.receipt")}
                  </div>
                  <div dir="ltr" style={{ fontSize: 17, fontWeight: 700 }}>
                    {order.id}
                  </div>
                  <div style={{ fontSize: 11, color: "#555555" }}>{placed}</div>
                  <div
                    style={{
                      display: "inline-block",
                      marginTop: 4,
                      border: "1px solid #111111",
                      borderRadius: 999,
                      padding: "1px 10px",
                      fontSize: 10.5,
                    }}
                  >
                    {t(STATUS_LABELS[status] as Parameters<typeof t>[0])}
                  </div>
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 18,
                  marginBottom: 16,
                  fontSize: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.4, color: "#777777", marginBottom: 3 }}>
                    {lang === "ar" ? "العميل" : "CUSTOMER"}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                    {order.customer.first} {order.customer.last}
                  </div>
                  <div dir="ltr" style={{ textAlign: lang === "ar" ? "right" : "left" }}>
                    {order.customer.phone}
                  </div>
                  <div dir="ltr" style={{ textAlign: lang === "ar" ? "right" : "left", color: "#555555" }}>
                    {order.customer.email}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.4, color: "#777777", marginBottom: 3 }}>
                    {lang === "ar" ? "عنوان التوصيل" : "DELIVERY ADDRESS"}
                  </div>
                  <div>{order.customer.address}</div>
                  <div>
                    {order.customer.city}، {order.customer.governorate}
                    {order.customer.postal ? ` ${order.customer.postal}` : ""}
                  </div>
                </div>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ borderBottom: "1.5px solid #111111" }}>
                    <th style={{ padding: "6px 4px", textAlign: "start", fontWeight: 600 }}>
                      {lang === "ar" ? "القطعة" : "ITEM"}
                    </th>
                    <th style={{ padding: "6px 4px", textAlign: "start", fontWeight: 600 }}>
                      {lang === "ar" ? "المقاس" : "SIZE"}
                    </th>
                    <th style={{ padding: "6px 4px", textAlign: "start", fontWeight: 600 }}>
                      {lang === "ar" ? "اللون" : "COLOUR"}
                    </th>
                    <th style={{ padding: "6px 4px", textAlign: "center", fontWeight: 600 }}>
                      {lang === "ar" ? "الكمية" : "QTY"}
                    </th>
                    <th style={{ padding: "6px 4px", textAlign: "end", fontWeight: 600 }}>
                      {lang === "ar" ? "الإجمالي" : "TOTAL"}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, index) => (
                    <tr key={`${item.id}-${item.size}-${index}`} style={{ borderBottom: "1px solid #dddddd" }}>
                      <td style={{ padding: "7px 4px" }}>
                        <div style={{ fontWeight: 600 }}>{bi(item.name)}</div>
                        <div style={{ fontSize: 10, color: "#777777" }} dir="ltr">
                          {(() => {
                            const p = byId(item.id);
                            return p ? variantSku(p, item.color.en, item.size) : item.id;
                          })()}
                        </div>
                      </td>
                      <td style={{ padding: "7px 4px" }}>{item.size}</td>
                      <td style={{ padding: "7px 4px" }}>{bi(item.color)}</td>
                      <td style={{ padding: "7px 4px", textAlign: "center" }}>×{item.qty}</td>
                      <td style={{ padding: "7px 4px", textAlign: "end", whiteSpace: "nowrap" }}>
                        {formatEGP(item.price * item.qty, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                <div style={{ width: "min(300px, 100%)", fontSize: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                    <span>{t("common.subtotal")}</span>
                    <span>{formatEGP(order.subtotal, lang)}</span>
                  </div>
                  {order.discount > 0 && (
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                      <span>{t("common.discount")}</span>
                      <span>−{formatEGP(order.discount, lang)}</span>
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                    <span>{t("common.shipping")}</span>
                    <span>
                      {order.deliveryFee === 0 ? t("common.free") : formatEGP(order.deliveryFee, lang)}
                    </span>
                  </div>
                  {order.codFee > 0 && (
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                      <span>{t("checkout.cod")}</span>
                      <span>{formatEGP(order.codFee, lang)}</span>
                    </div>
                  )}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderTop: "2px solid #111111",
                      marginTop: 6,
                      paddingTop: 6,
                      fontWeight: 800,
                      fontSize: 15,
                    }}
                  >
                    <span>{t("common.total")}</span>
                    <span>{formatEGP(order.total, lang)}</span>
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      border: "1.5px solid #111111",
                      padding: "5px 10px",
                      display: "flex",
                      justifyContent: "space-between",
                      fontWeight: 700,
                    }}
                  >
                    <span>{lang === "ar" ? "المطلوب عند الاستلام" : "DUE ON DELIVERY"}</span>
                    <span>{formatEGP(order.total, lang)}</span>
                  </div>
                  <div style={{ marginTop: 6, fontSize: 11, color: "#555555" }}>
                    {t("track.payment")}:{" "}
                    {order.payment === "cod"
                      ? t("checkout.codTab")
                      : order.payment === "wallet"
                        ? t("checkout.wallet")
                        : order.payment}
                  </div>
                </div>
              </div>
              <div
                style={{
                  marginTop: 18,
                  borderTop: "1px solid #bbbbbb",
                  paddingTop: 10,
                  fontSize: 10.5,
                  color: "#444444",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <span>
                  {lang === "ar"
                    ? "شكرًا لثقتك في TARVO — استبدال خلال 14 يوم، وأول استبدال مجاني."
                    : "Thanks for ordering from TARVO — 14-day exchanges, the first one is free."}
                </span>
                <span style={{ whiteSpace: "nowrap" }}>TARVO · EGYPT</span>
              </div>
            </div>
          </div>
        )}

        <p className="mt-5 text-[10px] text-bone/55">
          <Link
            href="/policies/returns"
            className="underline underline-offset-4 transition hover:text-bone"
          >
            {t("footer.returns")}
          </Link>
          <span className="text-bone/65" aria-hidden>{" · "}</span>
          <Link
            href="/policies/shipping"
            className="underline underline-offset-4 transition hover:text-bone"
          >
            {t("footer.shipping")}
          </Link>
        </p>
      </div>
    </div>
    </>
  );
}
