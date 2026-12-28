"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { formatEGP, cx, itemCount } from "@/lib/format";
import { track } from "@/lib/analytics";
import { addRecentOrder } from "@/lib/checkout-storage";
import { Mark } from "../Logo";
import { ProductVisual } from "../ProductVisual";
import { resolveSocialLinks, type Bi } from "@/lib/data";
import { manualWallet } from "@/lib/manual-wallet";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { deliveryEstimate } from "@/lib/delivery";

type SnapItem = {
  id?: string;
  name: Bi;
  size: string;
  color: Bi;
  tone: string;
  qty: number;
  price: number;
};

type Snapshot = {
  orderId: string;
  total: number;
  mode: string;
  email: string;
  payment: "card" | "wallet" | "cod";
  delivery: "standard" | "express";
  deliveryFee: number;
  subtotal: number;
  discount: number;
  codFee: number;
  emailed?: boolean;
  createdAt?: string;
  governorate?: string;
  customerFirst?: string;
  walletNumber?: string;
  walletName?: string;
  items: SnapItem[];
};

const KEY = "tarvo_last_order";

export function SuccessClient() {
  const { t, bi, lang } = useLang();
  const { settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);
  const products = useCatalog();
  const byId = (id: string) => products.find((p) => p.id === id);
  const { add, setOpen } = useCart();
  const { push } = useToast();
  const router = useRouter();
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [orderId, setOrderId] = useState("");
  const [demo, setDemo] = useState(false);
  const [walletManual, setWalletManual] = useState(false);
  const [origin, setOrigin] = useState("");
  const [ready, setReady] = useState(false);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [receiptDone, setReceiptDone] = useState(false);
  const [receiptError, setReceiptError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qOrder = params.get("order") || "";
    setOrderId(qOrder);
    setDemo(params.get("demo") === "1");
    setWalletManual(params.get("wallet") === "manual");
    setOrigin(window.location.origin);
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Snapshot;
        if (!qOrder || parsed.orderId === qOrder) setSnap(parsed);
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const ref = orderId || snap?.orderId || "";
  const firstName = snap?.customerFirst?.trim() || "";
  const walletInfo = manualWallet(settings);
  const isManualWallet = walletManual || snap?.mode === "manual";
  const walletNumber = snap?.walletNumber || walletInfo.number;
  const walletName = snap?.walletName || walletInfo.name;
  const walletWaText =
    lang === "ar"
      ? ref && snap
        ? `مرحبًا TARVO، أنا حوّلت ${snap.total} ج.م لطلب ${ref} على محفظة اتصالات كاش — دي صورة التحويل.`
        : `مرحبًا TARVO، عايز أبعت صورة تحويل محفظة${ref ? ` لطلب ${ref}` : ""}.`
      : ref && snap
        ? `Hi TARVO, I've transferred ${snap.total} EGP for order ${ref} to Etisalat Cash — here's the screenshot.`
        : `Hi TARVO, I'd like to send my wallet transfer screenshot${ref ? ` for order ${ref}` : ""}.`;

  const uploadReceipt = async (file: File | null | undefined) => {
    if (!file || !snap || !ref || receiptBusy) return;
    setReceiptError("");
    setReceiptBusy(true);
    try {
      if (!file.type.startsWith("image/")) throw new Error("type");
      const bitmap = await createImageBitmap(file);
      const max = 1000;
      const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      const image = canvas.toDataURL("image/jpeg", 0.72);
      const res = await fetch("/api/orders/receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: ref, email: snap.email, image }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !data?.ok) throw new Error("upload");
      setReceiptDone(true);
    } catch {
      setReceiptError(
        bi({
          en: "We couldn't upload that image. Try another photo, or send it on WhatsApp.",
          ar: "مقدرناش نرفع الصورة. جرّب صورة تانية أو ابعتها على واتساب.",
        })
      );
    }
    setReceiptBusy(false);
  };

  useEffect(() => {
    if (!snap) return;
    const key = `tarvo_purchase_tracked_${snap.orderId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* private mode — still send once for this render */
    }
    track("purchase", {
      orderId: snap.orderId,
      value: snap.total,
      items: snap.items.map((item) => ({
        id: item.id || item.name.en,
        name: item.name.en,
        price: item.price,
        qty: item.qty,
      })),
    });
  }, [snap]);

  useEffect(() => {
    if (!snap) return;
    addRecentOrder({
      id: snap.orderId,
      email: snap.email,
      total: snap.total,
      createdAt: snap.createdAt || new Date().toISOString(),
      items: snap.items.reduce((n, item) => n + item.qty, 0),
    });
  }, [snap]);

  const reorder = () => {
    if (!snap) return;
    let added = 0;
    for (const item of snap.items) {
      const product = item.id ? byId(item.id) : undefined;
      if (!product) continue;
      const color =
        product.colors.find((c) => c.hex === item.tone) ||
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

  const copyOrder = async () => {
    if (!ref) return;
    try {
      await navigator.clipboard.writeText(ref);
      push(t("toast.copied"));
    } catch {
      /* clipboard unavailable */
    }
  };

  // A share from the confirmation page carries the order number, so it reads
  // as a real recommendation rather than a bare link.
  const shareText =
    lang === "ar"
      ? `شوف TARVO — ملابس كل يوم مصنوعة في مصر${ref ? ` (أوردر ${ref})` : ""}: ${origin}`
      : `Check out TARVO — everyday essentials${ref ? ` (order ${ref})` : ""}: ${origin}`;
  const shareWaUrl = origin
    ? `${socialLinks.whatsappUrl}?text=${encodeURIComponent(shareText)}`
    : "";
  const copySite = async () => {
    if (!origin) return;
    try {
      await navigator.clipboard.writeText(origin);
      push(t("toast.copied"));
    } catch {
      /* clipboard unavailable */
    }
  };

  // The arrival step names this order's own window for its governorate,
  // computed from the same helper the checkout and the product page use.
  const arrivalWindow =
    snap && snap.createdAt
      ? deliveryEstimate("standard", snap.governorate ?? "", lang, new Date(snap.createdAt)).label
      : snap
        ? deliveryEstimate("standard", snap.governorate ?? "", lang).label
        : "";
  const steps = [
    { t: t("success.s1"), c: t("success.s1c") },
    { t: t("success.s2"), c: t("success.s2c") },
    {
      t: t("success.s3"),
      c: arrivalWindow
        ? lang === "ar"
          ? `وصولك المتوقع ${arrivalWindow} حسب محافظتك. أول استبدال مجاني خلال 14 يوم.`
          : `Expected to reach you ${arrivalWindow}, based on your governorate. The first exchange is free within 14 days.`
        : t("success.s3c"),
    },
  ];

  return (
    <section className="relative overflow-hidden pb-24 pt-[132px] md:pt-[148px]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 start-1/2 hidden h-[520px] w-[520px] -translate-x-1/2 rounded-full opacity-[0.18] blur-[90px] rtl:translate-x-1/2 md:block"
        style={{ background: "radial-gradient(circle, #c9ad8b 0%, transparent 65%)" }}
      />

      <div className="wrap relative">
        <div className="mx-auto max-w-3xl text-center">
          <div className="relative mx-auto h-20 w-20">
            <Mark className="h-full w-full text-sand" />
          </div>
          <p className="eyebrow mt-7 justify-center">
            <span className="dot-live" />
            {isManualWallet
              ? bi({ en: "Order saved", ar: "تم حفظ طلبك" })
              : t("success.kicker")}
          </p>
          <h1 className="display mt-5 whitespace-pre-line text-[clamp(2.6rem,8vw,5.6rem)]">
            {isManualWallet
              ? bi({ en: "One step\nleft.", ar: "فاضل\nخطوة واحدة." })
              : t("success.title")}
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-[13.5px] leading-relaxed text-bone/55">
            {isManualWallet ? t("success.manualCopy") : t("success.copy")}
          </p>

          <p className="mx-auto mt-4 max-w-lg text-[12px] leading-relaxed text-sand/90">
            {firstName
              ? bi({
                  en: `Welcome in, ${firstName} — your order is saved and we're taking care of it.`,
                  ar: `نورتنا يا ${firstName} — طلبك اتحفظ وإحنا هنعتني بيه.`,
                })
              : bi({
                  en: "Welcome in — your order is saved and we're taking care of it.",
                  ar: "نورتنا — طلبك اتحفظ وإحنا هنعتني بيه.",
                })}
          </p>

          {ref && (
            <div className="mx-auto mt-8 inline-flex items-center gap-3 rounded-full border border-bone/15 px-5 py-2.5">
              <span className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
                {t("success.order")}
              </span>
              <span className="num text-[12px] tabular-nums tracking-[0.08em] text-sand">{ref}</span>
              <button
                type="button"
                onClick={copyOrder}
                aria-label={bi({ en: "Copy order number", ar: "انسخ رقم الأوردر" })}
                className="grid h-8 w-8 place-items-center rounded-full border border-bone/15 text-bone/70 transition hover:border-sand/60 hover:text-sand"
              >
                <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
                  <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.1" />
                  <path d="M10.5 5.5v-1a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4.5v5A1.5 1.5 0 0 0 4 11h1" stroke="currentColor" strokeWidth="1.1" />
                </svg>
              </button>
            </div>
          )}

          {ref && (
            <div className="mx-auto mt-6 max-w-xl">
              <p className="text-[10px] tracking-[0.14em] text-bone/60 uppercase">
                {lang === "ar" ? "شارك لحد من صحابك" : "Share it with a friend"}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {shareWaUrl && (
                  <a
                    href={shareWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#25D366]/55 px-3.5 py-2 text-[10.5px] font-medium text-[#8fe6b0] transition hover:bg-[#25D366] hover:text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden>
                      <path d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    </svg>
                    {lang === "ar" ? "واتساب" : "WhatsApp"}
                  </a>
                )}
                {origin && (
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(origin)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-bone/20 px-3.5 py-2 text-[10.5px] font-medium text-bone/75 transition hover:border-sand hover:text-sand"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden>
                      <path d="M15.5 3.5H14a4 4 0 0 0-4 4v2.5H7.5v3.2H10v7.3h3.4v-7.3h2.5l.5-3.2h-3V7.6c0-.6.4-1 1-1h2.1V3.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                    </svg>
                    {lang === "ar" ? "فيسبوك" : "Facebook"}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => void copySite()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-bone/20 px-3.5 py-2 text-[10.5px] font-medium text-bone/75 transition hover:border-sand hover:text-sand"
                >
                  {lang === "ar" ? "انسخ اللينك" : "Copy link"}
                </button>
              </div>
            </div>
          )}

          {ref && (
            <p className="mt-4">
              <Link
                href={`/orders?order=${encodeURIComponent(ref)}`}
                className="inline-block py-2 text-[10.5px] tracking-[0.1em] text-bone/55 underline decoration-bone/20 underline-offset-4 uppercase transition hover:text-bone"
              >
                {t("success.track")}
              </Link>
            </p>
          )}

          {isManualWallet && walletNumber && (
            <div className="mx-auto mt-8 max-w-xl rounded-[3px] border border-[#c9ad8b]/35 bg-[#c9ad8b]/[0.06] p-5 text-start">
              <p className="display text-[17px] text-sand">
                {bi({ en: "Complete the wallet transfer", ar: "إتمام التحويل على المحفظة" })}
              </p>
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 rounded-[3px] border border-bone/12 bg-ink/40 px-4 py-3">
                <div>
                  <p className="text-[9px] tracking-[0.14em] text-bone/55 uppercase">
                    {t("checkout.manualWalletNumber")}
                  </p>
                  <p
                    dir="ltr"
                    className="num mt-0.5 text-[19px] tabular-nums tracking-[0.08em] text-bone"
                  >
                    {walletNumber}
                  </p>
                  {walletName && (
                    <p className="mt-0.5 text-[10.5px] text-bone/60">
                      {t("checkout.manualWalletName")}: {walletName}
                    </p>
                  )}
                </div>
                {snap && (
                  <div className="text-end">
                    <p className="text-[9px] tracking-[0.14em] text-bone/55 uppercase">
                      {t("success.manualAmount")}
                    </p>
                    <p className="num mt-0.5 text-[17px] tabular-nums text-sand">
                      {formatEGP(snap.total, lang)}
                    </p>
                  </div>
                )}
              </div>
              <p className="mt-3 text-[10.5px] text-bone/60">
                {t("success.manualPending")}
              </p>
              <a
                href={`${socialLinks.whatsappUrl}?text=${encodeURIComponent(walletWaText)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-bone mt-4 w-full"
              >
                <span>{t("success.manualSend")}</span>
              </a>
              {snap && (
                <div className="mt-4 border-t border-bone/10 pt-4">
                  <p className="text-[10px] leading-relaxed text-bone/60">
                    {bi({
                      en: "Already transferred? Upload the screenshot here and we'll verify it.",
                      ar: "حوّلت خلاص؟ ارفع صورة التحويل هنا وإحنا هنراجعها.",
                    })}
                  </p>
                  {receiptDone ? (
                    <p className="mt-2 text-[11px] text-sand">
                      {bi({
                        en: "Screenshot received — we'll verify the transfer and confirm your order.",
                        ar: "وصلتنا الصورة — هنراجع التحويل ونأكد طلبك.",
                      })}
                    </p>
                  ) : (
                    <>
                      <label className="btn btn-outline mt-3 w-full cursor-pointer">
                        <span>
                          {receiptBusy
                            ? bi({ en: "Uploading…", ar: "جارٍ الرفع…" })
                            : bi({ en: "Choose screenshot", ar: "اختار صورة التحويل" })}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          disabled={receiptBusy}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.currentTarget.value = "";
                            void uploadReceipt(file);
                          }}
                        />
                      </label>
                      {receiptError && (
                        <p className="mt-2 text-[10.5px] text-[#e0a08c]">{receiptError}</p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {(demo || snap?.mode === "demo") && (
            <p className="mx-auto mt-5 max-w-md rounded-[3px] border border-dashed border-bone/20 px-4 py-2.5 text-[10.5px] leading-relaxed text-bone/65">
              {t("success.demo")}
            </p>
          )}
        </div>

        <div className="mx-auto mt-14 grid max-w-5xl gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          <div className="order-2 lg:order-1">
            <h2 className="text-[10px] tracking-[0.2em] text-bone/65 uppercase">{t("success.what")}</h2>
            <ol className="mt-5 space-y-0 border-t border-bone/12">
              {steps.map((s, i) => (
                <li key={s.t} className="flex gap-5 border-b border-bone/12 py-5">
                  <span className="num mt-0.5 text-[11px] tabular-nums text-sand/80">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-[13px] text-bone/85">{s.t}</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-bone/65">{s.c}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {snap && (
                <button type="button" onClick={reorder} className="btn btn-bone flex-1">
                  <span>{bi({ en: "Buy it again", ar: "اشتري من جديد" })}</span>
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
              )}
              <Link href="/shop" className={`btn flex-1 ${snap ? "btn-outline" : "btn-bone"}`}>
                <span>{t("success.cta")}</span>
                <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
                  <path
                    d="M5 12h14m-6-6 6 6-6 6"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            </div>


            <a
              href={`${socialLinks.whatsappUrl}?text=${encodeURIComponent(
                lang === "ar"
                  ? `مرحبًا TARVO، أحتاج مساعدة بشأن الطلب ${ref}.`
                  : `Hi TARVO, I need help with order ${ref}.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="-mt-2 inline-block py-2 text-[10.5px] text-bone/60 underline underline-offset-4 transition hover:text-bone"
            >
              {t("success.contact")}
            </a>

            {snap?.email && (
              <p className="mt-4 text-[10.5px] text-bone/55">
                {snap.emailed
                  ? lang === "ar"
                    ? "أرسلنا التأكيد إلى "
                    : "Confirmation sent to "
                  : t("success.noEmail")}
                <span className="text-bone/55">{snap.email}</span>
              </p>
            )}
          </div>

          <aside className="order-1 lg:order-2">
            <div className="border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
              <div className="flex items-center justify-between border-b border-bone/10 pb-4">
                <h2 className="text-[10px] tracking-[0.18em] uppercase">
                  {t("checkout.summary")}
                </h2>
                {snap && (
                  <span className="num text-[9.5px] tabular-nums tracking-[0.1em] text-bone/60">
                    {itemCount(
                      snap.items.reduce((n, i) => n + i.qty, 0),
                      lang
                    )}
                  </span>
                )}
              </div>

              {!ready ? (
                <div className="py-10 text-center text-[10px] tracking-[0.16em] text-bone/55 uppercase">
                  {t("common.loading")}…
                </div>
              ) : snap ? (
                <>
                  <ul className="py-2">
                    {snap.items.map((item, i) => {
                      const thumb = item.id ? byId(item.id) : undefined;
                      return (
                      <li key={i} className="flex items-center gap-3 py-2.5">
                        <div
                          className="relative h-[54px] w-[42px] shrink-0 overflow-hidden rounded-[2px]"
                          style={{ background: item.tone }}
                        >
                          {thumb ? (
                            <ProductVisual
                              product={thumb}
                              color={item.tone}
                              showMeta={false}
                              className="h-full w-full"
                            />
                          ) : (
                            <span className="absolute inset-0 grid place-items-center">
                              <Mark
                                className="h-5 w-5 text-bone/55"
                                strokeWidth={1.4}
                                hole={false}
                              />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="display truncate text-[13px]">{bi(item.name)}</p>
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

                  <div className="space-y-1.5 border-t border-bone/10 py-4 text-[11px] text-bone/55">
                    <div className="flex justify-between">
                      <span>{t("common.subtotal")}</span>
                      <span className="num tabular-nums text-bone/80">
                        {formatEGP(snap.subtotal, lang)}
                      </span>
                    </div>
                    {snap.discount > 0 && (
                      <div className="flex justify-between text-sand">
                        <span>{t("common.discount")}</span>
                        <span className="num tabular-nums">−{formatEGP(snap.discount, lang)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>{t("common.shipping")}</span>
                      <span className="num tabular-nums">
                        {snap.deliveryFee === 0 ? t("common.free") : formatEGP(snap.deliveryFee, lang)}
                      </span>
                    </div>
                    {snap.codFee > 0 && (
                      <div className="flex justify-between">
                        <span>{t("checkout.cod")}</span>
                        <span className="num tabular-nums">{formatEGP(snap.codFee, lang)}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between border-t border-bone/15 pt-4">
                    <span className="text-[10px] tracking-[0.18em] uppercase">{t("common.total")}</span>
                    <span className="num text-[22px] tabular-nums">
                      {formatEGP(snap.total, lang)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-bone/10 pt-4 text-[9px] tracking-[0.12em] text-bone/55 uppercase">
                    <span>
                      {snap.payment === "cod"
                        ? t("checkout.codTab")
                        : snap.payment === "wallet"
                          ? snap.mode === "manual"
                            ? t("checkout.walletManual")
                            : t("checkout.wallet")
                          : bi({ en: "Card (older order)", ar: "كارت (طلب أقدم)" })}
                    </span>
                    <span>
                      {snap.delivery === "express"
                        ? bi({ en: "Express delivery (older order)", ar: "توصيل سريع (طلب أقدم)" })
                        : t("checkout.standard")}
                    </span>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center">
                  <p className="text-[12px] leading-relaxed text-bone/65">
                    {bi({
                      en: "Order details are not stored on this device. Track your order with your number and email.",
                      ar: "تفاصيل الأوردر مش محفوظة على الجهاز ده. تابع طلبك برقم الأوردر والموبايل أو الإيميل.",
                    })}
                  </p>
                  {ref && (
                    <Link
                      href={`/orders?order=${encodeURIComponent(ref)}`}
                      className="btn btn-outline mt-5"
                    >
                      <span>{t("success.track")}</span>
                    </Link>
                  )}
                </div>
              )}
            </div>

            <p className={cx("mt-4 px-1 text-center text-[10px] text-bone/55")}>
              {t("common.madeIn")}
            </p>
            <p className="mt-2 px-1 text-center text-[11px] text-bone/60">
              {bi({ en: "Come back soon — we'll be here.", ar: "نورتنا — مستنيك تاني." })}
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
