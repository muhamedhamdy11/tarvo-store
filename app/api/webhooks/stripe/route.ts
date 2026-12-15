import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { sendOrderEmails } from "@/lib/orders/email";
import { appendAudit, getOrder, updateOrder } from "@/lib/orders/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TOLERANCE_SECONDS = 300;

type StripeEvent = {
  id?: string;
  type?: string;
  data?: {
    object?: {
      id?: string;
      payment_status?: string;
      amount_total?: number;
      client_reference_id?: string | null;
      metadata?: Record<string, string> | null;
    };
  };
};

function verify(raw: string, header: string | null, secret: string) {
  if (!header) return false;
  const parts: Record<string, string> = {};
  for (const chunk of header.split(",")) {
    const [key, value] = chunk.split("=");
    if (key && value) parts[key.trim()] = value.trim();
  }
  const timestamp = Number(parts.t);
  const signature = parts.v1;
  if (!timestamp || !signature) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > TOLERANCE_SECONDS) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${parts.t}.${raw}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Webhook not configured. Set STRIPE_WEBHOOK_SECRET." },
      { status: 503 }
    );
  }

  const raw = await request.text();
  if (!verify(raw, request.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(raw) as StripeEvent;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const session = event.data?.object;
  const orderId = session?.metadata?.order_id || session?.client_reference_id || "";

  if (!orderId) {
    // Unrelated event: acknowledge so Stripe stops retrying.
    return NextResponse.json({ received: true, ignored: true });
  }

  const order = await getOrder(orderId);
  if (!order) {
    await appendAudit({
      event: event.type || "unknown",
      stripeEvent: event.id,
      orderId,
      result: "order-not-found",
    });
    return NextResponse.json({ received: true, missing: true });
  }

  if (event.type === "checkout.session.completed" && session?.payment_status === "paid") {
    // Never trust the session alone: the amount Stripe collected must
    // match this order's total (in cents) before we call it paid.
    const expectedCents = Math.round(order.total * 100);
    if (
      typeof session.amount_total !== "number" ||
      session.amount_total !== expectedCents
    ) {
      await appendAudit({
        event: event.type,
        stripeEvent: event.id,
        orderId: order.id,
        amount: session.amount_total,
        expected: expectedCents,
        result: "amount-mismatch",
      });
      return NextResponse.json({ received: true, mismatch: true });
    }
    if (order.paymentStatus !== "paid") {
      const paid = await updateOrder(order.id, { paymentStatus: "paid" });
      await appendAudit({
        event: event.type,
        stripeEvent: event.id,
        orderId: order.id,
        amount: session.amount_total,
        result: "paid",
      });
      if (paid) {
        const result = await sendOrderEmails(paid).catch(() => ({
          customer: false,
          owner: false,
        }));
        if (result.customer || result.owner) {
          await updateOrder(paid.id, { emails: result }).catch(() => undefined);
        }
      }
    }
    return NextResponse.json({ received: true });
  }

  if (event.type === "checkout.session.expired") {
    await appendAudit({
      event: event.type,
      stripeEvent: event.id,
      orderId: order.id,
      result: "expired",
    });
    return NextResponse.json({ received: true });
  }

  if (event.type === "checkout.session.async_payment_failed") {
    await updateOrder(order.id, { paymentStatus: "pending" }).catch(() => undefined);
    await appendAudit({
      event: event.type,
      stripeEvent: event.id,
      orderId: order.id,
      result: "async-payment-failed",
    });
    return NextResponse.json({ received: true });
  }

  return NextResponse.json({ received: true, ignored: true });
}
