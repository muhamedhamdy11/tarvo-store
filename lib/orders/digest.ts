import type { Product, StoreSettings } from "@/lib/data";
import { lowStockEntries } from "@/lib/data";
import { getCatalogState } from "@/lib/catalog/store";
import { appendAudit, listOrders } from "@/lib/orders/store";
import { emailConfigured, sendEmail } from "@/lib/orders/email";
import { sendOwnerWhatsApp, whatsappConfigured } from "@/lib/notifications/whatsapp";
import type { Order } from "./types";

/**
 * Daily owner digest — one message that answers "what happened today and
 * what needs my money or attention?": today's orders, refusals/returns,
 * COD cash collected vs still due, low stock and flagged orders.
 *
 * Deterministic and serverless-friendly: the Vercel cron calls
 * /api/cron/digest once a day, or the owner presses "Send now" in the
 * dashboard. Email goes through Resend (already configured for orders);
 * WhatsApp/Telegram-style alerts reuse the owner notification channels.
 */

function cairoDay(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function egp(n: number) {
  return `${new Intl.NumberFormat("en-EG", { maximumFractionDigits: 0 }).format(n)} ج.م`;
}

export type DigestLowStock = {
  product: string;
  color: string;
  size: string;
  qty: number;
};

export type DigestFlagged = {
  id: string;
  total: number;
  level: "watch" | "high";
  flags: string[];
};

export type Digest = {
  day: string;
  orders: {
    count: number;
    value: number;
    newWaiting: number;
    packed: number;
    onTheWay: number;
    deliveredToday: number;
  };
  returns: {
    returnedToday: number;
    returnedValueToday: number;
    cancelledToday: number;
    refused: number;
    noAnswer: number;
    other: number;
  };
  cod: {
    collectedTodayCount: number;
    collectedTodayValue: number;
    dueCount: number;
    dueValue: number;
    onTheWayCount: number;
    onTheWayValue: number;
  };
  lowStock: {
    count: number;
    soldOutCount: number;
    items: DigestLowStock[];
  };
  flagged: DigestFlagged[];
};

function isLostStatus(status: string) {
  return status === "cancelled" || status === "returned";
}

/** Build the digest from live orders + products (pure, unit-testable). */
export function computeDigest(
  orders: Order[],
  products: Product[],
  now: Date = new Date()
): Digest {
  const today = cairoDay(now);
  const real = orders.filter((o) => o.mode !== "demo");

  const createdToday = real.filter((o) => cairoDay(new Date(o.createdAt)) === today);
  const activeToday = createdToday.filter((o) => !isLostStatus(o.status));

  const deliveredToday = real.filter(
    (o) =>
      o.status === "delivered" &&
      (o.statusHistory ?? []).some(
        (e) => e.status === "delivered" && cairoDay(new Date(e.at)) === today
      )
  );

  const returnedToday = real.filter(
    (o) =>
      o.status === "returned" &&
      cairoDay(new Date(o.returnInfo?.at ?? o.updatedAt ?? o.createdAt)) === today
  );
  const cancelledToday = real.filter(
    (o) =>
      o.status === "cancelled" &&
      (o.statusHistory ?? []).some(
        (e) => e.status === "cancelled" && cairoDay(new Date(e.at)) === today
      )
  );

  const reasonCount = (reasons: string[]) =>
    returnedToday.filter((o) => reasons.includes(o.returnInfo?.reason ?? "other")).length;

  const collectedToday = real.filter(
    (o) => o.collectedAt && cairoDay(new Date(o.collectedAt)) === today
  );
  const due = real.filter(
    (o) =>
      o.payment === "cod" &&
      o.status === "delivered" &&
      !o.collectedAt
  );
  const onTheWay = real.filter(
    (o) =>
      o.payment === "cod" &&
      (o.status === "shipped" || o.status === "in_transit")
  );

  const lowItems: DigestLowStock[] = [];
  let soldOutCount = 0;
  for (const p of products) {
    if (p.hidden) continue;
    for (const entry of lowStockEntries(p, 3)) {
      if (entry.qty === 0) soldOutCount += 1;
      lowItems.push({
        product: p.name.ar || p.name.en,
        color: entry.color.ar || entry.color.en,
        size: entry.size,
        qty: entry.qty,
      });
    }
  }
  lowItems.sort((a, b) => a.qty - b.qty || a.product.localeCompare(b.product, "ar"));

  const flagged: DigestFlagged[] = real
    .filter((o) => o.risk && !isLostStatus(o.status) && o.status !== "delivered")
    .map((o) => ({
      id: o.id,
      total: o.total,
      level: o.risk!.level,
      flags: o.risk!.flags,
    }));

  return {
    day: today,
    orders: {
      count: createdToday.length,
      value: round2(activeToday.reduce((n, o) => n + o.total, 0)),
      newWaiting: real.filter((o) => o.status === "new").length,
      packed: real.filter((o) => o.status === "packed").length,
      onTheWay: real.filter((o) => o.status === "shipped" || o.status === "in_transit").length,
      deliveredToday: deliveredToday.length,
    },
    returns: {
      returnedToday: returnedToday.length,
      returnedValueToday: round2(returnedToday.reduce((n, o) => n + o.total, 0)),
      cancelledToday: cancelledToday.length,
      refused: reasonCount(["refused"]),
      noAnswer: reasonCount(["no_answer", "wrong_address"]),
      other: returnedToday.length - reasonCount(["refused"]) - reasonCount(["no_answer", "wrong_address"]),
    },
    cod: {
      collectedTodayCount: collectedToday.length,
      collectedTodayValue: round2(collectedToday.reduce((n, o) => n + (o.collectedAmount ?? o.total), 0)),
      dueCount: due.length,
      dueValue: round2(due.reduce((n, o) => n + o.total, 0)),
      onTheWayCount: onTheWay.length,
      onTheWayValue: round2(onTheWay.reduce((n, o) => n + o.total, 0)),
    },
    lowStock: {
      count: lowItems.length,
      soldOutCount,
      items: lowItems.slice(0, 8),
    },
    flagged,
  };
}

/** Compact Arabic text for WhatsApp / push channels (max ~1000 chars). */
export function digestText(d: Digest): string {
  const lines: string[] = [];
  lines.push(`ملخص TARVO — ${d.day}`);
  lines.push(
    `النهارده: ${d.orders.count} أوردر بقيمة ${egp(d.orders.value)}${
      d.orders.deliveredToday ? ` — اتسلّم ${d.orders.deliveredToday}` : ""
    }`
  );
  lines.push(
    `شغال دلوقتي: ${d.orders.newWaiting} جديد · ${d.orders.packed} بيتجهّز · ${d.orders.onTheWay} في الطريق`
  );
  if (d.returns.returnedToday || d.returns.cancelledToday) {
    lines.push(
      `مرتجع النهارده: ${d.returns.returnedToday} (${egp(d.returns.returnedValueToday)})` +
        (d.returns.refused ? ` — رفض ${d.returns.refused}` : "") +
        (d.returns.noAnswer ? ` — مردّش ${d.returns.noAnswer}` : "") +
        (d.returns.other ? ` — تاني ${d.returns.other}` : "") +
        (d.returns.cancelledToday ? ` · ملغي ${d.returns.cancelledToday}` : "")
    );
  } else {
    lines.push("مرتجع النهارده: مفيش ✓");
  }
  lines.push(
    `كاش محصّل النهارده: ${egp(d.cod.collectedTodayValue)} (${d.cod.collectedTodayCount})`
  );
  if (d.cod.dueCount > 0) {
    lines.push(
      `مستحق عند شركة الشحن: ${egp(d.cod.dueValue)} (${d.cod.dueCount} أوردر متسلّم)` +
        (d.cod.onTheWayCount ? ` + ${egp(d.cod.onTheWayValue)} في الطريق` : "")
    );
  } else {
    lines.push(
      `مستحق تحصيله: مفيش متأخر ✓${
        d.cod.onTheWayCount ? ` — في الطريق ${egp(d.cod.onTheWayValue)} (${d.cod.onTheWayCount})` : ""
      }`
    );
  }
  if (d.lowStock.count > 0) {
    const names = [...new Set(d.lowStock.items.map((i) => i.product))].slice(0, 3).join("، ");
    lines.push(
      `مخزون قرب يخلص: ${d.lowStock.count} مقاس${d.lowStock.soldOutCount ? ` (${d.lowStock.soldOutCount} نفد)` : ""} — ${names}`
    );
  }
  if (d.flagged.length > 0) {
    lines.push(
      `أوردرات عليها تنبيه: ${d.flagged.length} — ${d.flagged.slice(0, 3).map((f) => f.id).join("، ")}`
    );
  }
  return lines.join("\n").slice(0, 1000);
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Arabic HTML email for the daily digest. */
export function digestEmailHtml(d: Digest): string {
  const row = (label: string, value: string, accent = false) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #e2dbce;font:400 12.5px/1.6 Helvetica,Arial,sans-serif;color:#5c564c">${esc(label)}</td>
      <td style="padding:10px 0;border-bottom:1px solid #e2dbce;font:600 13px/1.6 Helvetica,Arial,sans-serif;color:${accent ? "#8c3d2a" : "#08080a"};text-align:left">${esc(value)}</td>
    </tr>`;
  const lowRows =
    d.lowStock.items.length > 0
      ? `<div style="margin-top:18px">
          <p style="margin:0 0 6px;font:600 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.04em;color:#8a8275">مخزون قرب يخلص (${d.lowStock.count}${d.lowStock.soldOutCount ? ` · ${d.lowStock.soldOutCount} نفد` : ""})</p>
          <ul style="margin:0;padding:0 18px 0 0;font:400 12px/1.8 Helvetica,Arial,sans-serif;color:#3a362f">
            ${d.lowStock.items
              .map(
                (i) =>
                  `<li>${esc(i.product)} — ${esc(i.color)} / ${esc(i.size)}: ${
                    i.qty === 0 ? "نفد" : `${i.qty} متبقي`
                  }</li>`
              )
              .join("")}
          </ul>
        </div>`
      : `<p style="margin:18px 0 0;font:400 12px/1.7 Helvetica,Arial,sans-serif;color:#3a362f">مفيش حاجة قربت تخلص ✓</p>`;

  const flaggedRows =
    d.flagged.length > 0
      ? `<div style="margin-top:18px">
          <p style="margin:0 0 6px;font:600 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.04em;color:#8c3d2a">أوردرات عليها تنبيه (${d.flagged.length})</p>
          <ul style="margin:0;padding:0 18px 0 0;font:400 12px/1.8 Helvetica,Arial,sans-serif;color:#3a362f">
            ${d.flagged
              .slice(0, 8)
              .map(
                (f) =>
                  `<li><span style="font-family:monospace;direction:ltr;unicode-bidi:embed">${esc(f.id)}</span> — ${egp(f.total)} (${f.level === "high" ? "محتاج مكالمة" : "للمراجعة"})</li>`
              )
              .join("")}
          </ul>
        </div>`
      : "";

  return `<!doctype html><html dir="rtl" lang="ar"><body style="margin:0;background:#efe9de;padding:28px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;background:#f6f2ea;border:1px solid #e2dbce">
    <tr><td style="background:#08080a;padding:24px 26px;color:#efe9de;font:600 17px/1 Georgia,serif;letter-spacing:.28em">TARVO</td></tr>
    <tr><td style="padding:26px">
      <h1 style="margin:0;font:400 26px/1.2 Georgia,serif;color:#08080a">ملخص اليوم</h1>
      <p style="margin:6px 0 0;font:400 11.5px/1.6 Helvetica,Arial,sans-serif;color:#8a8275">${esc(d.day)} · بتوقيت القاهرة</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px">
        ${row("أوردرات النهارده", `${d.orders.count} — ${egp(d.orders.value)}`)}
        ${row("اتسلّم النهارده", String(d.orders.deliveredToday))}
        ${row("محتاج شغل", `${d.orders.newWaiting} جديد · ${d.orders.packed} بيتجهّز · ${d.orders.onTheWay} في الطريق`)}
        ${row("مرتجع النهارده", `${d.returns.returnedToday}${d.returns.returnedToday ? ` (${egp(d.returns.returnedValueToday)})` : ""}${d.returns.refused ? ` · رفض ${d.returns.refused}` : ""}${d.returns.noAnswer ? ` · مردّش ${d.returns.noAnswer}` : ""}`, d.returns.returnedToday > 0)}
        ${row("ملغي النهارده", String(d.returns.cancelledToday))}
        ${row("كاش محصّل النهارده", `${egp(d.cod.collectedTodayValue)} (${d.cod.collectedTodayCount})`)}
        ${row("مستحق عند شركة الشحن", `${egp(d.cod.dueValue)} (${d.cod.dueCount})`, d.cod.dueCount > 0)}
        ${row("كاش في الطريق", `${egp(d.cod.onTheWayValue)} (${d.cod.onTheWayCount})`)}
      </table>
      ${lowRows}
      ${flaggedRows}
      <p style="margin:22px 0 0;font:400 10.5px/1.6 Helvetica,Arial,sans-serif;color:#8a8275">افتح لوحة التحكم لمتابعة التفاصيل: <a href="${esc(process.env.NEXT_PUBLIC_SITE_URL || "https://tarvo-store.vercel.app")}/admin" style="color:#08080a">/admin</a></p>
    </td></tr>
  </table>
</body></html>`;
}

export type DigestResult = {
  ok: true;
  day: string;
  digest: Digest;
  text: string;
  email: { to: string; sent: boolean; configured: boolean };
  whatsapp: { sent: boolean; configured: boolean };
};

/** Send the daily digest to the owner (email + WhatsApp) and log it. */
export async function sendDailyDigest(
  settingsOverride?: StoreSettings,
  now: Date = new Date()
): Promise<DigestResult> {
  const [catalog, orders] = await Promise.all([
    getCatalogState(),
    listOrders(2000),
  ]);
  const settings = settingsOverride ?? catalog.settings;
  const digest = computeDigest(orders, catalog.products, now);
  const text = digestText(digest);
  const to = (settings.digestEmail || process.env.ORDER_NOTIFY_EMAIL || "").trim();
  const configured = emailConfigured();
  const sent = to
    ? await sendEmail(
        to,
        {
          subject: `ملخص TARVO اليومي — ${digest.day}`,
          html: digestEmailHtml(digest),
          text,
        },
        undefined
      )
    : false;
  const whatsappSent = await sendOwnerWhatsApp(text).catch(() => false);
  const waConfigured = whatsappConfigured();

  await appendAudit({
    action: "digest_sent",
    day: digest.day,
    emailTo: to || null,
    emailSent: sent,
    whatsappSent,
    orders: digest.orders.count,
  }).catch(() => undefined);

  return {
    ok: true,
    day: digest.day,
    digest,
    text,
    email: { to, sent, configured },
    whatsapp: { sent: whatsappSent, configured: waConfigured },
  };
}
