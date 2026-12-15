import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { appendAudit, getOrder, listOrders, updateOrder } from "@/lib/orders/store";
import { sendStatusUpdateEmail } from "@/lib/orders/email";
import { appendNotification } from "@/lib/notifications/store";
import { mapCourierStatus } from "@/lib/courier";
import { fireAutomationEvent, orderEventData } from "@/lib/automation/webhook";
import type { Order } from "@/lib/orders/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Inbound courier status updates. The courier company POSTs here with
 * header `x-courier-secret: <COURIER_INBOUND_SECRET>` and a JSON body:
 *   { "orderId": "TRV-…", "trackingNumber": "…", "status": "delivered" }
 * Either orderId or trackingNumber identifies the order. Mapped statuses:
 * delivered → order delivered (+ customer email); in_transit /
 * out_for_delivery → order shipped; failed/returned are recorded on the
 * shipment for the monthly report without changing the order status.
 */
export async function POST(request: Request) {
  const secret = process.env.COURIER_INBOUND_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ ok: false, code: "not_configured" }, { status: 503 });
  }
  const provided = request.headers.get("x-courier-secret") ?? "";
  const a = Buffer.from(provided);
  const b = Buffer.from(secret);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  let body: { orderId?: unknown; trackingNumber?: unknown; status?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const orderId =
    typeof body.orderId === "string" ? body.orderId.trim().toUpperCase() : "";
  const trackingNumber =
    typeof body.trackingNumber === "string"
      ? body.trackingNumber.trim()
      : "";
  const rawStatus =
    typeof body.status === "string" ? body.status.trim().slice(0, 80) : "";

  if ((!orderId && !trackingNumber) || !rawStatus) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  let order: Order | null = orderId ? await getOrder(orderId) : null;
  if (!order && trackingNumber) {
    const all = await listOrders(1000);
    order =
      all.find((o) => o.shipment?.trackingNumber === trackingNumber) ?? null;
  }
  if (!order) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  const mapped = mapCourierStatus(rawStatus);
  const now = new Date().toISOString();
  const shipment = {
    carrier: order.shipment?.carrier ?? "",
    trackingNumber: order.shipment?.trackingNumber ?? trackingNumber,
    trackingUrl: order.shipment?.trackingUrl ?? "",
    ...(order.shipment?.cost !== undefined ? { cost: order.shipment.cost } : {}),
    courierStatus: mapped,
    courierStatusRaw: rawStatus,
    courierUpdatedAt: now,
  };

  const settleDelivered =
    mapped === "delivered" && order.status !== "delivered";
  const markShipped =
    (mapped === "in_transit" || mapped === "out_for_delivery") &&
    (order.status === "new" || order.status === "packed");

  const next = await updateOrder(order.id, {
    shipment,
    ...(settleDelivered ? { status: "delivered" as const } : {}),
    ...(markShipped ? { status: "shipped" as const } : {}),
  });
  if (!next) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  await appendAudit({
    action: "courier_status",
    order: order.id,
    raw: rawStatus,
    mapped,
  });

  if (settleDelivered || markShipped) {
    const newStatus = settleDelivered ? "delivered" : "shipped";
    await sendStatusUpdateEmail(next, newStatus).catch(() => false);
    await appendNotification({
      type: "status",
      title: {
        en: `Courier update: order ${order.id} — ${mapped}`,
        ar: `تحديث من شركة الشحن: الطلب ${order.id} — ${rawStatus}`,
      },
      link: `/admin/orders/${order.id}`,
    });
    fireAutomationEvent("order.status_changed", {
      from: order.status,
      to: newStatus,
      courierStatus: mapped,
      ...orderEventData(next),
    });
  }

  return NextResponse.json({ ok: true, orderId: order.id, mapped });
}
