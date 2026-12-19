import type { Order, OrderStatus } from "./types";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://tarvo-store.vercel.app").replace(
  /\/$/,
  ""
);
const WA_DIGITS = (
  process.env.NEXT_PUBLIC_WHATSAPP ||
  process.env.WHATSAPP_NUMBER ||
  "201104436579"
).replace(/\D/g, "");

const STATUS_LABEL: Record<OrderStatus, { en: string; ar: string }> = {
  new: { en: "Order received", ar: "تم استلام الطلب" },
  packed: { en: "Being prepared", ar: "قيد التجهيز" },
  shipped: { en: "Picked up by the courier", ar: "مستلم من المندوب" },
  in_transit: { en: "On the way", ar: "في الطريق" },
  delivered: { en: "Delivered", ar: "تم التوصيل" },
  returned: { en: "Returned", ar: "مرتجع" },
  cancelled: { en: "Cancelled", ar: "ملغي" },
};

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function egp(value: number) {
  return `${new Intl.NumberFormat("en-EG").format(value)} EGP`;
}

function when(order: Order, lang: "en" | "ar") {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(order.createdAt));
}

function itemLine(order: Order) {
  return order.items
    .map(
      (item) =>
        `${langName(order.lang, item.name)} — ${item.size} / ${langName(
          order.lang,
          item.color
        )} × ${item.qty} — ${egp(item.price * item.qty)}`
    )
    .join("\n");
}

function langName(lang: "en" | "ar", value: { en: string; ar: string }) {
  return lang === "ar" ? value.ar : value.en;
}

type Copy = {
  kicker: string;
  title: string;
  intro: string;
  order: string;
  placed: string;
  summary: string;
  item: string;
  qty: string;
  subtotal: string;
  discount: string;
  shipping: string;
  cod: string;
  total: string;
  deliverTo: string;
  payment: string;
  delivery: string;
  track: string;
  trackHint: string;
  help: string;
  demo: string;
  standard: string;
  express: string;
  card: string;
  wallet: string;
  cash: string;
  footer: string;
};

function copyFor(lang: "en" | "ar"): Copy {
  return lang === "ar"
    ? {
        kicker: "تم تأكيد طلبك",
        title: "شكرًا لك.",
        intro:
          "بنجهّز قطعك بإيدينا. هتوصلك رسالة تانية أول ما المندوب يستلم الأوردر.",
        order: "الطلب",
        placed: "التاريخ",
        summary: "ملخص الطلب",
        item: "القطعة",
        qty: "الكمية",
        subtotal: "المجموع",
        discount: "الخصم",
        shipping: "الشحن",
        cod: "رسوم الدفع عند الاستلام",
        total: "الإجمالي",
        deliverTo: "التوصيل إلى",
        payment: "طريقة الدفع",
        delivery: "طريقة التوصيل",
        track: "تابع طلبك",
        trackHint: "استخدم رقم الطلب والإيميل ده.",
        help: "معاك سؤال؟ رد على الإيميل ده أو كلّمنا على واتساب.",
        demo: "ده طلب تجريبي — مفيش أي مبلغ اتخصم.",
        standard: "شحن عادي (١–٣ أيام عمل بالقاهرة والجيزة، ٣–٥ في باقي المحافظات)",
        express: "شحن سريع (طلب أقدم)",
        card: "كارت (طلب أقدم)",
        wallet: "محفظة إلكترونية",
        cash: "الدفع عند الاستلام",
        footer: "اتعمل بحب في القاهرة.",
      }
    : {
        kicker: "Order confirmed",
        title: "Thank you.",
        intro:
          "We're packing your pieces by hand. You'll get another email the moment the courier collects.",
        order: "Order",
        placed: "Placed",
        summary: "Order summary",
        item: "Item",
        qty: "Qty",
        subtotal: "Subtotal",
        discount: "Discount",
        shipping: "Shipping",
        cod: "Cash handling",
        total: "Total",
        deliverTo: "Deliver to",
        payment: "Payment",
        delivery: "Delivery",
        track: "Track your order",
        trackHint: "Use your order number and this email address.",
        help: "Questions? Reply to this email or message us on WhatsApp.",
        demo: "This was a demo order — no payment was taken.",
        standard: "Standard (1–3 working days Cairo & Giza, 3–5 elsewhere)",
        express: "Express (older order)",
        card: "Card (older order)",
        wallet: "Mobile wallet",
        cash: "Cash on delivery",
        footer: "Made with care in Cairo.",
      };
}

function row(label: string, value: string, strong = false) {
  return `<tr>
    <td style="padding:6px 0;color:${strong ? "#08080a" : "#6f6a60"};font:${strong ? "600" : "400"} 13px/1.4 Helvetica,Arial,sans-serif;text-align:start">${label}</td>
    <td style="padding:6px 0;color:#08080a;font:${strong ? "600" : "400"} 13px/1.4 Helvetica,Arial,sans-serif;text-align:end;white-space:nowrap">${value}</td>
  </tr>`;
}

export function customerEmail(order: Order) {
  const c = copyFor(order.lang);
  const rtl = order.lang === "ar";
  const dir = rtl ? "rtl" : "ltr";
  const align = rtl ? "right" : "left";
  const manualWallet =
    order.payment === "wallet" &&
    order.paymentStatus === "pending" &&
    order.mode === "manual" &&
    Boolean(order.walletNumber);
  const manualSubject = rtl
    ? `استلمنا طلبك ${order.id} — بانتظار تحويل محفظة اتصالات كاش`
    : `We received your TARVO order ${order.id} — wallet transfer pending`;
  const manualIntro = rtl
    ? "حجزنا لك القطع وطلبك محفوظ. فاضل خطوة واحدة: حوّل المبلغ على محفظة اتصالات كاش وابعتلنا صورة التحويل على واتساب، وأول ما نراجع التحويل هنأكد الطلب ونبدأ نجهّز قطعك."
    : "We've reserved your pieces. One step left: transfer the total to our Etisalat Cash wallet and send us the screenshot on WhatsApp. Once we verify it, we'll confirm the order and start preparing your pieces.";
  const walletWa = `https://wa.me/${WA_DIGITS}?text=${encodeURIComponent(
    rtl
      ? `مرحبًا تارفو، أنا حوّلت ${order.total} ج.م لطلب ${order.id} على محفظة اتصالات كاش — دي صورة التحويل.`
      : `Hi TARVO, I've transferred ${order.total} EGP for order ${order.id} to Etisalat Cash — here's the screenshot.`
  )}`;
  const manualBox = manualWallet
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;background:#fff7ec;border:1px solid #e8d3b3">
        <tr><td style="padding:16px" align="${align}">
          <p style="margin:0 0 6px;color:#08080a;font:600 10px/1.5 Helvetica,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase">${rtl ? "إتمام الدفع بمحفظة اتصالات كاش" : "Pay by Etisalat Cash"}</p>
          <p style="margin:0 0 8px;color:#5c564c;font:400 12.5px/1.8 Helvetica,Arial,sans-serif">
            ${rtl ? "حوّل" : "Transfer"} <strong style="color:#08080a">${egp(order.total)}</strong>
            ${rtl ? "على رقم المحفظة" : "to wallet number"}
            <strong dir="ltr" style="color:#08080a">${esc(order.walletNumber ?? "")}</strong>${order.walletName ? ` (${esc(order.walletName)})` : ""}
          </p>
          <p style="margin:0 0 10px;color:#5c564c;font:400 12px/1.7 Helvetica,Arial,sans-serif">
            ${rtl
              ? `بعد التحويل، ابعت صورة التحويل على واتساب مع رقم الأوردر <strong>${esc(order.id)}</strong>. مش هنعتبر الطلب مدفوع غير بعد ما نراجع التحويل.`
              : `After transferring, send the screenshot on WhatsApp with your order number <strong>${esc(order.id)}</strong>. The order is only marked paid once we verify the transfer.`}
          </p>
          <a href="${walletWa}" style="display:inline-block;background:#08080a;color:#efe9de;text-decoration:none;padding:11px 18px;font:500 10px/1 Helvetica,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase">${rtl ? "ابعت صورة التحويل" : "Send transfer screenshot"}</a>
        </td></tr>
      </table>`
    : "";
  const payLabel =
    order.payment === "cod"
      ? c.cash
      : order.payment === "wallet"
        ? c.wallet
        : c.card;
  const deliveryLabel =
    order.delivery === "express" ? c.express : c.standard;

  const items = order.items
    .map(
      (item) => `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #e2dbce;color:#08080a;font:400 13px/1.5 Helvetica,Arial,sans-serif" align="${align}">
          <strong style="font-weight:600">${esc(langName(order.lang, item.name))}</strong><br>
          <span style="color:#8a8275;font-size:11px">${esc(item.size)} · ${esc(
            langName(order.lang, item.color)
          )}</span>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #e2dbce;color:#6f6a60;font:400 12px/1.5 Helvetica,Arial,sans-serif" align="center">×${item.qty}</td>
        <td style="padding:12px 0;border-bottom:1px solid #e2dbce;color:#08080a;font:400 12px/1.5 Helvetica,Arial,sans-serif" align="${rtl ? "left" : "right"};white-space:nowrap">${egp(item.price * item.qty)}</td>
      </tr>`
    )
    .join("");

  const trackUrl = `${SITE}/orders?order=${encodeURIComponent(order.id)}&email=${encodeURIComponent(order.customer.email)}`;

  return {
    subject: manualWallet
      ? manualSubject
      : rtl
        ? `تأكيد طلبك ${order.id} — TARVO`
        : `Your TARVO order ${order.id} is confirmed`,
    html: `<!doctype html>
<html dir="${dir}" lang="${order.lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#efe9de">
  <div style="display:none;max-height:0;overflow:hidden">${esc(c.intro)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efe9de;padding:28px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#f6f2ea;border:1px solid #e2dbce">
        <tr><td style="background:#08080a;padding:26px 28px" align="${align}">
          <div style="color:#efe9de;font:600 18px/1 Georgia,serif;letter-spacing:.28em">TARVO</div>
          <div style="margin-top:10px;color:#c9ad8b;font:400 10px/1 Helvetica,Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase">${esc(c.kicker)}</div>
        </td></tr>
        <tr><td style="padding:30px 28px 10px" align="${align}">
          <h1 style="margin:0;color:#08080a;font:400 30px/1.1 Georgia,serif">${esc(c.title)}</h1>
          <p style="margin:12px 0 0;color:#5c564c;font:400 13.5px/1.7 Helvetica,Arial,sans-serif">${esc(manualWallet ? manualIntro : c.intro)}</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;border-top:1px solid #e2dbce;border-bottom:1px solid #e2dbce">
            ${row(c.order, esc(order.id), true)}
            ${row(c.placed, esc(when(order, order.lang)))}
          </table>
        </td></tr>
        <tr><td style="padding:18px 28px 0" align="${align}">
          <p style="margin:0 0 4px;color:#8a8275;font:600 9px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase">${esc(c.summary)}</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}</table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px">
            ${row(c.subtotal, egp(order.subtotal))}
            ${order.discount > 0 ? row(c.discount, `−${egp(order.discount)}`) : ""}
            ${row(c.shipping, order.deliveryFee === 0 ? "—" : egp(order.deliveryFee))}
            ${order.codFee > 0 ? row(c.cod, egp(order.codFee)) : ""}
            <tr><td colspan="2" style="border-top:1px solid #d9d1c3;padding-top:10px"></td></tr>
            ${row(c.total, egp(order.total), true)}
          </table>
        </td></tr>
        <tr><td style="padding:20px 28px 0" align="${align}">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efe9de;padding:16px">
            <tr><td style="padding:4px 0;color:#6f6a60;font:400 12px/1.6 Helvetica,Arial,sans-serif" align="${align}">
              <strong style="color:#08080a">${esc(c.deliverTo)}</strong><br>
              ${esc(order.customer.first)} ${esc(order.customer.last)}<br>
              ${esc(order.customer.address)}, ${esc(order.customer.city)}, ${esc(
                order.customer.governorate
              )}${order.customer.postal ? ` ${esc(order.customer.postal)}` : ""}<br>
              ${esc(order.customer.phone)}
            </td></tr>
          </table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px">
            ${row(c.payment, payLabel)}
            ${row(c.delivery, deliveryLabel)}
          </table>
          ${manualBox}
        </td></tr>
        <tr><td style="padding:22px 28px 0" align="${align}">
          <a href="${trackUrl}" style="display:inline-block;background:#08080a;color:#efe9de;text-decoration:none;padding:13px 22px;font:500 10px/1 Helvetica,Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase">${esc(c.track)}</a>
          <p style="margin:8px 0 0;color:#8a8275;font:400 11px/1.6 Helvetica,Arial,sans-serif">${esc(c.trackHint)}</p>
        </td></tr>
        <tr><td style="padding:22px 28px 30px" align="${align}">
          <p style="margin:0;color:#5c564c;font:400 12px/1.7 Helvetica,Arial,sans-serif">${esc(c.help)}</p>
          <p style="margin:14px 0 0;color:#8a8275;font:400 10.5px/1.6 Helvetica,Arial,sans-serif">
            TARVO · ${esc(c.footer)}<br>
            <a href="https://instagram.com/tarvo_eg" style="color:#9a6b45;text-decoration:none">@tarvo_eg</a> ·
            <a href="https://wa.me/${WA_DIGITS}" style="color:#9a6b45;text-decoration:none">WhatsApp</a>
          </p>
          ${order.paymentStatus === "demo" ? `<p style="margin:12px 0 0;color:#9a6b45;font:400 10.5px/1.6 Helvetica,Arial,sans-serif">${esc(c.demo)}</p>` : ""}
        </td></tr>
      </table>
      <p style="margin:14px 0 0;color:#8a8275;font:400 10px/1.5 Helvetica,Arial,sans-serif">© 2026 TARVO · Cairo</p>
    </td></tr>
  </table>
</body></html>`,
    text: [
      `TARVO — ${c.kicker}`,
      `${c.order}: ${order.id}`,
      `${c.placed}: ${when(order, order.lang)}`,
      "",
      itemLine(order),
      "",
      `${c.subtotal}: ${egp(order.subtotal)}`,
      order.discount > 0 ? `${c.discount}: −${egp(order.discount)}` : "",
      `${c.shipping}: ${order.deliveryFee === 0 ? "—" : egp(order.deliveryFee)}`,
      order.codFee > 0 ? `${c.cod}: ${egp(order.codFee)}` : "",
      `${c.total}: ${egp(order.total)}`,
      "",
      `${c.deliverTo}: ${order.customer.first} ${order.customer.last}, ${order.customer.address}, ${order.customer.city}, ${order.customer.governorate}`,
      `${c.payment}: ${payLabel}`,
      `${c.delivery}: ${deliveryLabel}`,
      manualWallet
        ? `${rtl ? "حوّل" : "Transfer"} ${egp(order.total)} ${rtl ? "على رقم محفظة اتصالات كاش" : "to the Etisalat Cash wallet"} ${order.walletNumber}${order.walletName ? ` (${order.walletName})` : ""} — ${rtl ? "وابعت صورة التحويل على واتساب مع رقم الأوردر" : "send the screenshot on WhatsApp with your order number"}: ${walletWa}`
        : "",
      "",
      `${c.track}: ${trackUrl}`,
      c.trackHint,
      order.paymentStatus === "demo" ? c.demo : "",
      "",
      "TARVO · " + c.footer,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function ownerEmail(order: Order) {
  const items = order.items
    .map(
      (item) =>
        `${item.name.en} — ${item.size} / ${item.color.en} × ${item.qty} = ${egp(
          item.price * item.qty
        )}`
    )
    .join("<br>");
  const textItems = itemLine(order);
  const c = order.customer;

  return {
    subject: `New order ${order.id} — ${egp(order.total)} — ${c.first} ${c.last}`,
    html: `<!doctype html><html><body style="margin:0;background:#f6f2ea;padding:20px;font:13px/1.6 Helvetica,Arial,sans-serif;color:#08080a">
      <h2 style="font:400 22px/1.2 Georgia,serif;margin:0 0 4px">New order ${esc(order.id)}</h2>
      <p style="margin:0 0 16px;color:#6f6a60">${esc(when(order, "en"))} · ${egp(order.total)} · ${order.payment}${order.paymentStatus === "demo" ? " (demo)" : ""}</p>
      <p style="margin:0 0 16px"><strong>${esc(c.first)} ${esc(c.last)}</strong><br>
      ${esc(c.email)} · ${esc(c.phone)}<br>
      ${esc(c.address)}, ${esc(c.city)}, ${esc(c.governorate)}${c.postal ? ` ${esc(c.postal)}` : ""}</p>
      <p style="margin:0 0 16px">${items}</p>
      <p style="margin:0 0 16px">Delivery: ${esc(order.delivery)} · Promo: ${esc(order.promo || "—")}${order.note ? `<br>Note: ${esc(order.note)}` : ""}</p>
      <p style="margin:0 0 20px"><strong>Total ${egp(order.total)}</strong></p>
      <p style="margin:0"><a href="${SITE}/admin/orders/${encodeURIComponent(order.id)}" style="color:#9a6b45">Open in the studio dashboard →</a></p>
    </body></html>`,
    text: [
      `New order ${order.id} — ${egp(order.total)}`,
      `${when(order, "en")} · ${order.payment} · ${order.delivery}`,
      `${c.first} ${c.last} · ${c.email} · ${c.phone}`,
      `${c.address}, ${c.city}, ${c.governorate}`,
      "",
      textItems,
      "",
      `Total: ${egp(order.total)}`,
      `${SITE}/admin/orders/${order.id}`,
    ].join("\n"),
  };
}

export function statusEmail(order: Order, status: OrderStatus) {
  const c = copyFor(order.lang);
  const label = STATUS_LABEL[status][order.lang];
  const rtl = order.lang === "ar";
  const title =
    status === "shipped"
      ? order.lang === "ar"
        ? "المندوب استلم طلبك."
        : "The courier has your order."
      : status === "in_transit"
        ? order.lang === "ar"
          ? "طلبك في الطريق إليك."
          : "Your order is on the way."
        : status === "delivered"
          ? order.lang === "ar"
            ? "أوردرك وصل."
            : "Your order has arrived."
          : status === "returned"
            ? order.lang === "ar"
              ? "الطلب رجع لنا."
              : "Your order was returned."
            : status === "cancelled"
              ? order.lang === "ar"
                ? "أوردرك اتلغى."
                : "Your order was cancelled."
              : `${label}.`;
  const body =
    status === "shipped"
      ? order.lang === "ar"
        ? "المندوب استلم طلبك من عندنا، وهيتواصل معاك قبل التسليم."
        : "The courier picked up your order from us — they'll contact you before delivery."
      : status === "in_transit"
        ? order.lang === "ar"
          ? "طلبك خرج للتوصيل. خلّي موبايلك معاك — المندوب هيتصل بيك قبل ما يوصل."
          : "Your order is out for delivery. Keep your phone close — the courier will call before arriving."
        : status === "delivered"
          ? order.lang === "ar"
            ? "نتمنى تعجبك. لو محتاج استبدال، عندك ١٤ يوم."
            : "We hope you love it. If something isn't right, you have 14 days."
          : status === "returned"
            ? order.lang === "ar"
              ? "الطلب رجع لنا ومفيش أي مبلغ اتخصم. لو لسه عايزه كلمنا على واتساب ونرتّبلك توصيل جديد."
              : "The order came back to us and nothing was charged. If you'd still like it, message us on WhatsApp and we'll arrange a new delivery."
            : status === "cancelled"
              ? order.lang === "ar"
                ? "لو ده مش متوقع، رد على الإيميل ده وفريقنا هيتابع."
                : "If this wasn't expected, reply to this email and we'll sort it."
              : status === "packed"
                ? order.lang === "ar"
                  ? "بنجهز القطع بتاعتك دلوقتي عندنا، وأول ما تتحرك هنحدّثك هنا."
                  : "We're preparing your pieces now — we'll update you as soon as it moves."
                : order.lang === "ar"
                  ? "حالة أوردرك اتحدثت."
                  : "Your order status has been updated.";

  const trackUrl = `${SITE}/orders?order=${encodeURIComponent(order.id)}&email=${encodeURIComponent(order.customer.email)}`;
  const ship = order.shipment;
  const shipLine =
    ship && (ship.carrier || ship.trackingNumber)
      ? `${order.lang === "ar" ? "شركة الشحن" : "Courier"}: ${ship.carrier}${
          ship.trackingNumber
            ? ` · ${order.lang === "ar" ? "رقم التتبع" : "Tracking"}: ${ship.trackingNumber}`
            : ""
        }`
      : "";

  return {
    subject: rtl
      ? `${label} — طلبك ${order.id}`
      : `${label} — order ${order.id}`,
    html: `<!doctype html><html dir="${rtl ? "rtl" : "ltr"}" lang="${order.lang}"><body style="margin:0;background:#efe9de;padding:28px 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#f6f2ea;border:1px solid #e2dbce">
        <tr><td style="background:#08080a;padding:24px 26px;color:#efe9de;font:600 17px/1 Georgia,serif;letter-spacing:.28em">TARVO</td></tr>
        <tr><td style="padding:28px 26px">
          <h1 style="margin:0;font:400 28px/1.15 Georgia,serif;color:#08080a">${esc(title)}</h1>
          <p style="margin:12px 0 0;font:400 13.5px/1.7 Helvetica,Arial,sans-serif;color:#5c564c">${esc(body)}</p>
          <p style="margin:18px 0 0;font:400 12px/1.6 Helvetica,Arial,sans-serif;color:#8a8275">${esc(c.order)} <strong style="color:#08080a">${esc(order.id)}</strong></p>
          ${shipLine ? `<p style="margin:8px 0 0;font:400 12px/1.6 Helvetica,Arial,sans-serif;color:#8a8275">${esc(shipLine)}</p>` : ""}
          <p style="margin:18px 0 0"><a href="${trackUrl}" style="color:#9a6b45;font:400 12px/1.6 Helvetica,Arial,sans-serif">${esc(c.track)} →</a></p>
          <p style="margin:26px 0 0;font:400 11px/1.6 Helvetica,Arial,sans-serif;color:#8a8275">${esc(c.help)}</p>
        </td></tr>
      </table>
    </body></html>`,
    text: `${label}\n${body}${shipLine ? `\n${shipLine}` : ""}\n\n${c.order}: ${order.id}\n${trackUrl}\n\n${c.help}`,
  };
}

async function send(to: string, mail: { subject: string; html: string; text: string }, replyTo?: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM;
  if (!key || !from) return false;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: replyTo || process.env.ORDER_NOTIFY_EMAIL || undefined,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend ${res.status}: ${detail.slice(0, 220)}`);
  }
  return true;
}

export async function sendOrderEmails(order: Order) {
  const result = { customer: false, owner: false };
  if (!process.env.RESEND_API_KEY || !process.env.ORDER_EMAIL_FROM) {
    console.info("[orders] email not configured — order saved without emails", order.id);
    return result;
  }

  const jobs: Promise<void>[] = [];
  jobs.push(
    send(order.customer.email, customerEmail(order)).then(
      (ok) => {
        result.customer = ok;
      },
      (error) => console.error("[orders] customer email failed", error)
    )
  );

  const notify = process.env.ORDER_NOTIFY_EMAIL;
  if (notify) {
    jobs.push(
      send(notify, ownerEmail(order), order.customer.email).then(
        (ok) => {
          result.owner = ok;
        },
        (error) => console.error("[orders] owner email failed", error)
      )
    );
  }

  await Promise.all(jobs);
  return result;
}

export async function sendStatusUpdateEmail(order: Order, status: OrderStatus) {
  if (!process.env.RESEND_API_KEY || !process.env.ORDER_EMAIL_FROM) return false;
  try {
    return await send(order.customer.email, statusEmail(order, status));
  } catch (error) {
    console.error("[orders] status email failed", error);
    return false;
  }
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.ORDER_EMAIL_FROM);
}

/** Generic transactional send (daily digest, alerts). */
export async function sendEmail(
  to: string,
  mail: { subject: string; html: string; text: string },
  replyTo?: string
): Promise<boolean> {
  if (!emailConfigured()) return false;
  try {
    return await send(to, mail, replyTo);
  } catch (error) {
    console.error("[orders] email send failed", error);
    return false;
  }
}

/**
 * Automatic review invite sent once, when the order is marked delivered.
 * Links to the first piece's product page with the order number + email
 * pre-filled so the review is verified and publishes instantly.
 */
export function reviewRequestEmail(order: Order) {
  const ar = order.lang === "ar";
  const slug = order.items[0]?.slug ?? "";
  const first = order.items[0];
  const productName = first ? langName(order.lang, first.name) : "";
  const link = slug
    ? `${SITE}/product/${encodeURIComponent(slug)}?reviewOrder=${encodeURIComponent(order.id)}&reviewEmail=${encodeURIComponent(order.customer.email)}#reviews`
    : `${SITE}/orders`;
  const subject = ar
    ? `إيه رأيك في طلبك ${order.id}؟ — TARVO`
    : `How was your order ${order.id}? — TARVO`;
  const intro = ar
    ? `نتمنى تكون القطعة عجبتك. رأيك بيساعدنا نطوّر الخامات والمقاسات، وبيريّح اللي جاي بعدك.`
    : `We hope you're loving your pieces. Your honest review helps us improve and helps the next customer choose.`;
  const cta = ar ? "اكتب رأيك في دقيقة" : "Leave a review in a minute";
  const hint = ar
    ? "رقم الطلب وإيميلك هيتحطوا لوحدهم — تقييمك هيظهر بعلامة «موثّق» على طول."
    : "Your order number and email are pre-filled — your review appears instantly with a Verified badge.";
  const html = `<!doctype html><html dir="${ar ? "rtl" : "ltr"}" lang="${ar ? "ar" : "en"}"><body style="margin:0;background:#efe9de;padding:28px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#f6f2ea;border:1px solid #e2dbce">
    <tr><td style="background:#08080a;padding:24px 26px;color:#efe9de;font:600 17px/1 Georgia,serif;letter-spacing:.28em">TARVO</td></tr>
    <tr><td style="padding:28px 26px">
      <h1 style="margin:0;font:400 28px/1.15 Georgia,serif;color:#08080a">${ar ? "رأيك يفرق معانا." : "Your review matters."}</h1>
      <p style="margin:12px 0 0;font:400 13.5px/1.7 Helvetica,Arial,sans-serif;color:#5c564c">${esc(intro)}</p>
      <p style="margin:14px 0 0;font:400 12px/1.6 Helvetica,Arial,sans-serif;color:#8a8275">${esc(productName)} · ${esc(order.id)}</p>
      <p style="margin:20px 0 0"><a href="${link}" style="display:inline-block;background:#08080a;color:#efe9de;text-decoration:none;padding:13px 22px;font:500 10px/1 Helvetica,Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase">${esc(cta)}</a></p>
      <p style="margin:10px 0 0;font:400 11px/1.6 Helvetica,Arial,sans-serif;color:#8a8275">${esc(hint)}</p>
    </td></tr>
  </table>
</body></html>`;
  const text = `${productName} · ${order.id}\n${intro}\n\n${cta}: ${link}\n${hint}`;
  return { subject, html, text };
}

export async function sendReviewRequestEmail(order: Order): Promise<boolean> {
  if (!emailConfigured()) return false;
  try {
    return await send(order.customer.email, reviewRequestEmail(order));
  } catch (error) {
    console.error("[orders] review request email failed", error);
    return false;
  }
}
