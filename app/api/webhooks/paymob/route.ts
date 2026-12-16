import { NextResponse } from "next/server";
import { appendAudit, getOrder, updateOrder } from "@/lib/orders/store";
import { sendOrderEmails } from "@/lib/orders/email";
import { appendNotification } from "@/lib/notifications/store";
import { verifyPaymobHmac } from "@/lib/payments/paymob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaymobObj = Record<string, unknown> & {
  order?: Record<string, unknown>;
  payment_key_claims?: { extra?: { merchant_order_id?: string } };
};

/**
 * Paymob transactional webhook. Paymob sends POST
 * `/api/webhooks/paymob?hmac=…` with body `{ type, obj }`.
 * A payment is marked paid only when:
 *   • the HMAC-SHA512 signature is valid (PAYMOB_HMAC_SECRET),
 *   • success === true and pending !== true,
 *   • the amount (cents) matches the order total, and currency is EGP.
 */
export async function POST(request: Request) {
  const secret = process.env.PAYMOB_HMAC_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ ok: false, code: "not_configured" }, { status: 503 });
  }

  const url = new URL(request.url);
  const hmac = url.searchParams.get("hmac") ?? "";
  if (!hmac) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  let body: { type?: unknown; obj?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  const obj = (body?.obj && typeof body.obj === "object" ? body.obj : null) as PaymobObj | null;
  if (!obj) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  if (!verifyPaymobHmac(obj as Record<string, unknown>, hmac, secret)) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  const paymobOrder = (obj.order && typeof obj.order === "object"
    ? obj.order
    : {}) as Record<string, unknown>;
  const orderIdRaw =
    paymobOrder.merchant_order_id ??
    obj.payment_key_claims?.extra?.merchant_order_id ??
    "";
  const orderId = typeof orderIdRaw === "string" ? orderIdRaw.trim().toUpperCase() : "";
  if (!orderId) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const order = await getOrder(orderId);
  if (!order) {
    await appendAudit({
      event: "paymob_webhook",
      paymobOrderId: paymobOrder.id ?? null,
      orderId,
      result: "order-not-found",
    });
    return NextResponse.json({ received: true, missing: true });
  }

  const amountCents = Number(obj.amount_cents);
  const currency = typeof obj.currency === "string" ? obj.currency.toUpperCase() : "";
  const paid =
    obj.success === true &&
    obj.pending !== true &&
    amountCents === Math.round(order.total * 100) &&
    currency === "EGP";

  if (!paid) {
    await appendAudit({
      event: "paymob_webhook",
      paymobOrderId: paymobOrder.id ?? null,
      orderId: order.id,
      success: obj.success === true,
      pending: obj.pending === true,
      amountCents: Number.isFinite(amountCents) ? amountCents : null,
      expectedCents: Math.round(order.total * 100),
      currency,
      result: "not_paid",
    });
    if (obj.success === true && obj.pending !== true) {
      // Paid flag but wrong amount/currency — never mark paid, alert the owner.
      await appendNotification({
        type: "payment",
        title: {
          en: `Paymob payment for ${order.id} did not match the order total`,
          ar: `دفعة Paymob للأوردر ${order.id} مش مطابقة لإجمالي الطلب`,
        },
        body: `${amountCents / 100} ${currency} vs ${order.total} EGP`,
        link: `/admin/orders/${order.id}`,
      });
    }
    return NextResponse.json({ received: true });
  }

  if (order.paymentStatus !== "paid") {
    const updated = await updateOrder(order.id, { paymentStatus: "paid" });
    await appendAudit({
      event: "paymob_webhook",
      paymobOrderId: paymobOrder.id ?? null,
      orderId: order.id,
      amountCents,
      result: "paid",
    });
    if (updated) {
      const result = await sendOrderEmails(updated).catch(() => ({
        customer: false,
        owner: false,
      }));
      if (result.customer || result.owner) {
        await updateOrder(updated.id, { emails: result }).catch(() => undefined);
      }
      await appendNotification({
        type: "payment",
        title: {
          en: `Payment received for order ${order.id} — ${order.total} EGP`,
          ar: `تم استلام دفع الأوردر ${order.id} — ${order.total} ج.م`,
        },
        link: `/admin/orders/${order.id}`,
      });
    }
  }

  return NextResponse.json({ received: true });
}
