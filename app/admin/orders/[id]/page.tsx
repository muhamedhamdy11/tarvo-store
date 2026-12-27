import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminNav } from "@/components/admin/AdminNav";
import { OrderActions } from "@/components/admin/OrderActions";
import { OrderStatusControl } from "@/components/admin/OrderStatusControl";
import { OrderCustomerEditor } from "@/components/admin/OrderCustomerEditor";
import { PrintButton } from "@/components/admin/PrintButton";
import { getCatalogProducts } from "@/lib/catalog/store";
import { computeOrderProfit } from "@/lib/orders/profit";
import { Mark } from "@/components/Logo";
import { ProductVisual } from "@/components/ProductVisual";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import { riskFlagLabels, RETURN_REASON_COPY } from "@/lib/orders/protection";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";
import { getOrder } from "@/lib/orders/store";
import { getAccountingState } from "@/lib/accounting/store";
import { productById } from "@/lib/data";
import { variantSku } from "@/lib/sku";

export const dynamic = "force-dynamic";

function money(value: number, lang: AdminLang = "ar") {
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} ${
    lang === "ar" ? "ج.م" : "EGP"
  }`;
}

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const store = await cookies();
  const lang: AdminLang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";
  const moneyFor = (value: number) => money(value, lang);
  const c = ADMIN_COPY[lang];

  if (!adminConfigured()) {
    return (
      <section className="pb-24 pt-8">
        <div className="wrap max-w-2xl">
          <h1 className="display text-[clamp(2rem,5vw,3.2rem)]">
            {c.configTitle}
          </h1>
          <p className="mt-4 text-[13px] leading-relaxed text-bone/70">
            {c.configCopy}
          </p>
          <pre className="mt-6 overflow-x-auto border border-bone/12 bg-[#0b0b0e] p-4 text-[11.5px] text-sand">
            {c.configCode}
          </pre>
        </div>
      </section>
    );
  }

  if (!(await isAdmin())) {
    return (
      <section className="pb-24 pt-8">
        <div className="wrap">
          <AdminLogin lang={lang} />
        </div>
      </section>
    );
  }

  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const placed = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(order.createdAt));

  const emailConfigured = Boolean(
    process.env.RESEND_API_KEY && process.env.ORDER_EMAIL_FROM
  );

  const fmtWhen = (iso: string) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Cairo",
    }).format(new Date(iso));
  const catalogForProfit = await getCatalogProducts();
  const profit = computeOrderProfit(
    order,
    new Map(catalogForProfit.map((p) => [p.id, p.costPrice ?? 0]))
  );
  const accState = await getAccountingState();
  const collectedLabel = order.collectedAt
    ? new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Cairo",
      }).format(new Date(order.collectedAt))
    : undefined;

  // Ready-to-send WhatsApp message for this order stage (opens a chat with
  // the customer, text prefilled — the owner just presses send).
  const waDigitsRaw = order.customer.phone.replace(/\D/g, "");
  const waDigits = waDigitsRaw.startsWith("0")
    ? `20${waDigitsRaw.slice(1)}`
    : waDigitsRaw;
  const itemsSummary = order.items
    .map(
      (i) =>
        `${lang === "ar" ? i.name.ar : i.name.en} (${i.size} · ${
          lang === "ar" ? i.color.ar : i.color.en
        }) ×${i.qty}`
    )
    .join("\n");
  const waText =
    order.status === "shipped"
      ? lang === "ar"
        ? `أهلًا ${order.customer.first} 👋\nطلبك رقم ${order.id} اتشحن النهاردة${order.shipment?.carrier ? ` مع ${order.shipment.carrier}` : ""} 🚚\n${order.shipment?.trackingNumber ? `رقم التتبع: ${order.shipment.trackingNumber}\n` : ""}${order.shipment?.trackingUrl ? `تتبع شحنتك من هنا: ${order.shipment.trackingUrl}\n` : ""}هتوصلك مكالمة من المندوب قبل التسليم.`
        : `Hi ${order.customer.first} 👋\nYour order ${order.id} shipped today${order.shipment?.carrier ? ` with ${order.shipment.carrier}` : ""} 🚚\n${order.shipment?.trackingNumber ? `Tracking number: ${order.shipment.trackingNumber}\n` : ""}${order.shipment?.trackingUrl ? `Track it here: ${order.shipment.trackingUrl}\n` : ""}The courier will call you before delivery.`
      : order.status === "delivered"
        ? lang === "ar"
          ? `أهلًا ${order.customer.first} 👋\nطلبك رقم ${order.id} اتسلّم 💗\nلو المقاس مش مناسب أو فيه أي حاجة، كلمنا في خلال 14 يوم ونبدّله أو نرجّعهولك.`
          : `Hi ${order.customer.first} 👋\nYour order ${order.id} was delivered 💗\nIf the size isn't right, message us within 14 days and we'll exchange or refund it.`
        : lang === "ar"
          ? `أهلًا ${order.customer.first} 👋\nطلبك رقم ${order.id} وصلنا:\n${itemsSummary}\nالإجمالي ${moneyFor(order.total)}${order.payment === "cod" ? " — الدفع عند الاستلام" : ""}\nتأكدي الطلب بكده؟`
          : `Hi ${order.customer.first} 👋\nYour order ${order.id} is in:\n${itemsSummary}\nTotal ${moneyFor(order.total)}${order.payment === "cod" ? " — cash on delivery" : ""}\nPlease confirm it's correct.`;
  const waHref =
    waDigits.length >= 8
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`
      : null;
  const waLabel =
    order.status === "shipped"
      ? c.waShipped
      : order.status === "delivered"
        ? c.waDelivered
        : c.waConfirm;

  return (
    <section className="pb-24 pt-8 md:pt-10">
      <div className="wrap">
        <AdminNav />
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-2 text-[9.5px] tracking-[0.16em] text-bone/65 uppercase transition hover:text-bone"
        >
          <svg viewBox="0 0 24 24" className="h-3 w-3 rtl:rotate-180" fill="none">
            <path
              d="M19 12H5m6 6-6-6 6-6"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {c.detailBack}
        </Link>

        <div className="mt-6 flex flex-wrap items-start justify-between gap-5 border-b border-bone/10 pb-6">
          <div>
            <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
              {c.order}
            </p>
            <h1 className="num mt-2 text-[clamp(1.7rem,4vw,2.4rem)] tabular-nums tracking-[0.04em] text-sand">
              {order.id}
            </h1>
            <p className="mt-2 text-[11px] text-bone/65">
              {c.placed} · {placed}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-3 py-1.5 text-[8.5px] tracking-[0.12em] uppercase ${
                order.status === "cancelled"
                  ? "border-bone/15 text-bone/60"
                  : order.status === "returned"
                    ? "border-[#e0a08c]/40 text-[#e0a08c]"
                    : "border-sand/35 text-sand"
              }`}
            >
              {c.statusLabels[order.status]}
            </span>
            <span className="rounded-full border border-bone/20 px-3 py-1.5 text-[8.5px] tracking-[0.12em] text-bone/55 uppercase">
              {c.paymentStatusLabels[order.paymentStatus]}
            </span>
            <span className="rounded-full border border-bone/20 px-3 py-1.5 text-[8.5px] tracking-[0.12em] text-bone/55 uppercase">
              {c.paymentLabels[order.payment]}
            </span>
            <PrintButton label={c.printSlip} />
            {waHref && order.status !== "cancelled" && order.status !== "returned" && (
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline"
              >
                <span>{waLabel}</span>
              </a>
            )}
          </div>
        </div>

        <OrderStatusControl orderId={order.id} initialStatus={order.status} lang={lang} />

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <div>
            <h2 className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
              {c.summary}
            </h2>
            <ul className="mt-4 border-t border-bone/12">
              {order.items.map((item, index) => {
                const product = productById(item.id);
                return (
                  <li
                    key={`${item.id}-${item.size}-${index}`}
                    className="flex items-center gap-4 border-b border-bone/10 py-3.5"
                  >
                    <div
                      className="relative h-[62px] w-[48px] shrink-0 overflow-hidden rounded-[2px]"
                      style={{ background: item.hex }}
                    >
                      {product ? (
                        <ProductVisual
                          product={product}
                          color={item.hex}
                          showMeta={false}
                          className="h-full w-full"
                        />
                      ) : (
                        <span className="absolute inset-0 grid place-items-center">
                          <Mark className="h-5 w-5 text-bone/55" hole={false} />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="display truncate text-[14px]">
                        {lang === "ar" ? item.name.ar : item.name.en}
                      </p>
                      <p className="mt-0.5 text-[9.5px] tracking-[0.08em] text-bone/60 uppercase">
                        {item.size} ·{" "}
                        {lang === "ar" ? item.color.ar : item.color.en} · ×
                        {item.qty}
                      </p>
                    </div>
                    <span className="num shrink-0 text-[12px] tabular-nums text-bone/80">
                      {moneyFor(item.price * item.qty)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 space-y-1.5 text-[11.5px] text-bone/55">
              <div className="flex justify-between">
                <span>{c.subtotal}</span>
                <span className="num tabular-nums text-bone/80">
                  {moneyFor(order.subtotal)}
                </span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-sand">
                  <span>
                    {c.discount}
                    {order.promo ? ` · ${order.promo}` : ""}
                  </span>
                  <span className="num tabular-nums">−{moneyFor(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>{c.shipping}</span>
                <span className="num tabular-nums">
                  {order.deliveryFee === 0 ? "—" : moneyFor(order.deliveryFee)}
                </span>
              </div>
              {order.codFee > 0 && (
                <div className="flex justify-between">
                  <span>{c.cod}</span>
                  <span className="num tabular-nums">{moneyFor(order.codFee)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-bone/15 pt-3">
                <span className="text-[10px] tracking-[0.18em] uppercase">
                  {c.total}
                </span>
                <span className="num text-[20px] tabular-nums">
                  {moneyFor(order.total)}
                </span>
              </div>
            </div>

            {order.note && (
              <div className="mt-6 border border-bone/12 bg-bone/[0.02] p-4">
                <p className="text-[9px] tracking-[0.16em] text-bone/60 uppercase">
                  {c.note}
                </p>
                <p className="mt-2 text-[12px] leading-relaxed text-bone/65">
                  {order.note}
                </p>
              </div>
            )}
          </div>

          <aside className="space-y-6">
            <div className="border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
              <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
                {c.customer}
              </p>
              <p className="mt-3 text-[14px] text-bone/85">
                {order.customer.first} {order.customer.last}
              </p>
              <div className="mt-3 space-y-1.5 text-[11.5px] leading-relaxed text-bone/70">
                <p>
                  <a
                    href={`mailto:${order.customer.email}`}
                    className="text-bone/70 underline underline-offset-4 hover:text-bone"
                  >
                    {order.customer.email}
                  </a>
                </p>
                <p>
                  <a
                    href={`tel:${order.customer.phone}`}
                    className="text-bone/70 hover:text-bone"
                  >
                    {order.customer.phone}
                  </a>
                </p>
                <p className="pt-2 text-bone/65">
                  {c.deliverTo}
                  <br />
                  <span className="text-bone/70">
                    {order.customer.address}
                    <br />
                    {order.customer.city}, {order.customer.governorate}
                    {order.customer.postal ? ` ${order.customer.postal}` : ""}
                  </span>
                </p>
                <p className="pt-1">
                  {c.deliveryLabel}:{" "}
                  {c.deliveryLabels[order.delivery]}
                </p>
                {order.whatsappOptIn && (
                  <p className="pt-1 text-sand/80">{c.waOptIn}</p>
                )}
              </div>

              <div className="mt-5 border-t border-bone/10 pt-4">
                <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
                  {c.emails}
                </p>
                <div className="mt-2 flex justify-between text-[10.5px] text-bone/70">
                  <span>{c.customerEmail}</span>
                  <span className={order.emails.customer ? "text-sand" : ""}>
                    {order.emails.customer ? c.sent : c.notSent}
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-[10.5px] text-bone/70">
                  <span>{c.ownerEmail}</span>
                  <span className={order.emails.owner ? "text-sand" : ""}>
                    {order.emails.owner ? c.sent : c.notSent}
                  </span>
                </div>
              </div>
            </div>

            {order.paymentProof?.image && (
              <div className="border border-sand/30 bg-[#0b0b0e] p-5 md:p-6">
                <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
                  {lang === "ar" ? "صورة تحويل المحفظة" : "Wallet transfer screenshot"}
                </p>
                <a
                  href={order.paymentProof.image}
                  download={`${order.id}-wallet-transfer.jpg`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 block overflow-hidden rounded-[2px] border border-bone/12"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={order.paymentProof.image}
                    alt={lang === "ar" ? "صورة التحويل" : "Transfer screenshot"}
                    className="w-full"
                  />
                </a>
                <p className="mt-2 text-[10px] text-bone/60">
                  {lang === "ar" ? "اترفعت" : "Uploaded"} · {fmtWhen(order.paymentProof.uploadedAt)}
                </p>
              </div>
            )}

            <div className="border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
              <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
                {c.orderProfitTitle}
              </p>
              <div className="mt-4 space-y-1.5 text-[11.5px] text-bone/55">
                <div className="flex justify-between">
                  <span>{c.profitGoods}</span>
                  <span className="num tabular-nums text-bone/80">{moneyFor(profit.goodsRevenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{c.profitCost}</span>
                  <span className="num tabular-nums text-bone/80">−{moneyFor(profit.cogs)}</span>
                </div>
                <div className="flex justify-between">
                  <span>
                    {c.shipping} ({c.profitCharged})
                  </span>
                  <span className="num tabular-nums text-bone/80">{moneyFor(profit.shippingCharged)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{c.profitCourier}</span>
                  <span className="num tabular-nums text-bone/80">−{moneyFor(profit.courierCost)}</span>
                </div>
                {profit.codFee > 0 && (
                  <div className="flex justify-between text-bone/65">
                    <span>{c.profitCod}</span>
                    <span className="num tabular-nums">{moneyFor(profit.codFee)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between border-t border-bone/15 pt-3">
                  <span className="text-[10px] tracking-[0.18em] uppercase">
                    {c.profitNet}
                  </span>
                  <span className={`num text-[18px] tabular-nums ${profit.netProfit < 0 ? "text-[#e0a08c]" : "text-sand"}`}>
                    {moneyFor(profit.netProfit)}
                  </span>
                </div>
                <p className="pt-1 text-[10px] text-bone/60">
                  {c.profitMargin}: {profit.marginPct}%
                </p>
              </div>
              {profit.courierCostEstimated && (
                <p className="mt-3 text-[10.5px] leading-relaxed text-bone/65">
                  {c.profitCourierEstimated}
                </p>
              )}
              {profit.missingCost && (
                <p className="mt-2 text-[10.5px] leading-relaxed text-[#e0a08c]">
                  {c.profitCostUnknown}
                </p>
              )}
              {(order.mode === "demo" ||
                order.status === "cancelled" ||
                order.status === "returned") && (
                <p className="mt-2 text-[10.5px] text-bone/60">{c.profitExcluded}</p>
              )}
            </div>

            {order.risk ? (
              <div className="border border-[#e0a08c]/40 bg-[#e0a08c]/[0.05] p-5 md:p-6">
                <p className="text-[9px] tracking-[0.2em] text-[#e0a08c] uppercase">
                  {c.riskTitle}
                </p>
                <p className="mt-3 text-[13px] text-bone/85">
                  {order.risk.level === "high" ? c.riskHigh : c.riskWatch}
                </p>
                <ul className="mt-3 space-y-1.5">
                  {riskFlagLabels(order.risk.flags, lang).map((label, i) => (
                    <li key={i} className="text-[11.5px] leading-relaxed text-bone/75">
                      • {label}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[10.5px] leading-relaxed text-bone/60">{c.riskHint}</p>
              </div>
            ) : order.status !== "cancelled" && order.mode !== "demo" ? (
              <div className="border border-bone/12 bg-[#0b0b0e] px-5 py-4 md:px-6">
                <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">{c.riskTitle}</p>
                <p className="mt-2 text-[11px] text-bone/60">{c.riskClear}</p>
              </div>
            ) : null}

            <OrderCustomerEditor
              orderId={order.id}
              initialCustomer={order.customer}
              initialNote={order.note}
              lang={lang}
            />

            <OrderActions
              orderId={order.id}
              initialStatus={order.status}
              emailConfigured={emailConfigured}
              lang={lang}
              payment={order.payment}
              paymentStatus={order.paymentStatus}
              orderMode={order.mode}
              walletNumber={order.walletNumber}
              walletName={order.walletName}
              collectedAt={order.collectedAt}
              collectedAmount={order.collectedAmount}
              collectedLabel={collectedLabel}
              accounts={accState.accounts}
              initialShipment={order.shipment}
              initialReturnInfo={order.returnInfo}
              statusHistory={(order.statusHistory ?? [
                { status: order.status, at: order.createdAt },
              ]).map((e) => ({ status: e.status, atLabel: fmtWhen(e.at) }))}
            />
          </aside>
        </div>

        <div
          className="print-area hidden print:block"
          dir={lang === "ar" ? "rtl" : "ltr"}
          style={{
            color: "#111111",
            background: "#ffffff",
            fontFamily: "'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif",
            fontSize: 13,
            lineHeight: 1.7,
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
                tarvo.eg@gmail.com · +20 110 443 6579
              </div>
            </div>
            <div style={{ textAlign: lang === "ar" ? "left" : "right" }}>
              <div style={{ fontSize: 10, letterSpacing: 2, color: "#777777", textTransform: "uppercase" }}>
                {c.packingSlip}
              </div>
              <div dir="ltr" style={{ fontSize: 17, fontWeight: 700 }}>
                {order.id}
              </div>
              <div style={{ fontSize: 11, color: "#555555" }}>
                {c.placed} · {placed}
              </div>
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
                {order.status}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 16, fontSize: 12 }}>
            <div>
              <div style={{ fontSize: 9.5, letterSpacing: 1.4, color: "#777777", marginBottom: 3 }}>
                {c.customer}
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
                <th style={{ padding: "6px 4px", textAlign: "start", fontWeight: 600 }}>{c.summary}</th>
                <th style={{ padding: "6px 4px", textAlign: "start", fontWeight: 600 }}>
                  {lang === "ar" ? "المقاس" : "SIZE"}
                </th>
                <th style={{ padding: "6px 4px", textAlign: "start", fontWeight: 600 }}>
                  {lang === "ar" ? "اللون" : "COLOUR"}
                </th>
                <th style={{ padding: "6px 4px", textAlign: "center", fontWeight: 600 }}>{c.qty}</th>
                <th style={{ padding: "6px 4px", textAlign: "end", fontWeight: 600 }}>{c.total}</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={`${item.id}-${item.size}-${index}`} style={{ borderBottom: "1px solid #dddddd" }}>
                  <td style={{ padding: "7px 4px" }}>
                    <div style={{ fontWeight: 600 }}>
                      {lang === "ar" ? item.name.ar : item.name.en}
                    </div>
                    <div style={{ fontSize: 10, color: "#777777" }} dir="ltr">
                      {(() => {
                        const p = catalogForProfit.find((x) => x.id === item.id);
                        return p ? variantSku(p, item.color.en, item.size) : item.id;
                      })()}
                    </div>
                  </td>
                  <td style={{ padding: "7px 4px" }}>{item.size}</td>
                  <td style={{ padding: "7px 4px" }}>
                    {lang === "ar" ? item.color.ar : item.color.en}
                  </td>
                  <td style={{ padding: "7px 4px", textAlign: "center" }}>×{item.qty}</td>
                  <td style={{ padding: "7px 4px", textAlign: "end", whiteSpace: "nowrap" }}>
                    {moneyFor(item.price * item.qty)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
            <div style={{ width: "min(300px, 100%)", fontSize: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                <span>{c.subtotal}</span>
                <span>{moneyFor(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                  <span>{c.discount}</span>
                  <span>−{moneyFor(order.discount)}</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                <span>{c.shipping}</span>
                <span>{order.deliveryFee === 0 ? (lang === "ar" ? "مجاني" : "Free") : moneyFor(order.deliveryFee)}</span>
              </div>
              {order.codFee > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                  <span>{c.cod}</span>
                  <span>{moneyFor(order.codFee)}</span>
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
                <span>{c.total}</span>
                <span>{moneyFor(order.total)}</span>
              </div>
            </div>
          </div>

          {order.payment === "cod" && (
            <div
              style={{
                marginTop: 10,
                border: "1.5px solid #111111",
                padding: "6px 12px",
                fontWeight: 700,
                fontSize: 14,
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <span>{c.collectOnDelivery}</span>
              <span>{moneyFor(order.total)}</span>
            </div>
          )}

          {order.shipment?.trackingNumber && (
            <div style={{ marginTop: 8, fontSize: 12 }}>
              {c.trackingNumber}:{" "}
              <span dir="ltr" style={{ fontWeight: 600 }}>
                {order.shipment.trackingNumber}
              </span>
              {order.shipment.carrier ? ` · ${order.shipment.carrier}` : ""}
            </div>
          )}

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
    </section>
  );
}
