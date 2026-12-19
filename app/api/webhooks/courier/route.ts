import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { appendAudit, getOrder, listOrders, updateOrder } from "@/lib/orders/store";
import { sendReviewRequestEmail, sendStatusUpdateEmail } from "@/lib/orders/email";
import { syncStockForStatus } from "@/lib/orders/stock";
import { appendNotification } from "@/lib/notifications/store";
import { mapCourierStatus } from "@/lib/courier";
import { fireAutomationEvent, orderEventData } from "@/lib/automation/webhook";
import type { Order } from "@/lib/orders/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Inbound courier status updates. The courier company POSTs here with either
 * header `x-courier-secret: <COURIER_INBOUND_SECRET>` or
 * `Authorization: Bearer <COURIER_INBOUND_SECRET>` and a JSON body:
 *   { "orderId": "TRV-…", "trackingNumber": "…", "status": "delivered" }
 * Either orderId or trackingNumber identifies the order. Mapped statuses:
 * delivered → order delivered (+ customer email); in_transit /
 * out_for_delivery → order shipped; failed is recorded on the shipment and
 * alerts the owner without changing the order status or stock (stock stays
 * reserved until the owner cancels or marks the order returned); returned →
 * order returned.
 */
function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = process.env.COURIER_INBOUND_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ ok: false, code: "not_configured" }, { status: 503 });
  }
  const headerSecret = request.headers.get("x-courier-secret")?.trim() ?? "";
  const authorization = request.headers.get("authorization")?.trim() ?? "";
  const bearer = /^bearer\s+/i.test(authorization)
    ? authorization.replace(/^bearer\s+/i, "").trim()
    : "";
  const provided = headerSecret || bearer;
  if (!provided || !secretMatches(provided, secret)) {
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

  // Map the courier's status onto our lifecycle. Terminal orders (cancelled,
  // returned) are never silently re-opened by a late courier ping.
  const terminal = order.status === "cancelled" || order.status === "returned";
  let targetStatus: Order["status"] | null = null;
  if (mapped === "delivered" && order.status !== "delivered" && !terminal) {
    targetStatus = "delivered";
  } else if (
    (mapped === "in_transit" || mapped === "out_for_delivery") &&
    ["new", "packed", "shipped"].includes(order.status)
  ) {
    targetStatus = "in_transit";
  } else if (mapped === "returned" && !terminal) {
    targetStatus = "returned";
  }

  const next = await updateOrder(order.id, {
    shipment,
    ...(targetStatus ? { status: targetStatus } : {}),
    ...(targetStatus === "returned"
      ? { returnInfo: { reason: "courier_return" as const, note: rawStatus, at: now } }
      : {}),
  });
  if (!next) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  await appendAudit({
    action: "courier_status",
    order: order.id,
    raw: rawStatus,
    mapped,
    ...(targetStatus ? { statusFrom: order.status, statusTo: targetStatus } : {}),
  });

  if (mapped === "failed" && !terminal) {
    // Failed delivery attempt: keep the order status and reserved stock as-is
    // (the owner decides whether to retry, cancel or mark it returned), but
    // surface it clearly so nothing slips through. Notify once per distinct
    // raw status so repeated courier pings don't spam the feed.
    const alreadyAlerted =
      order.shipment?.courierStatus === "failed" &&
      order.shipment?.courierStatusRaw === rawStatus;
    if (!alreadyAlerted) {
      await appendNotification({
        type: "status",
        title: {
          en: `Courier couldn't deliver order ${order.id} — ${rawStatus}. Order status unchanged; stock still reserved.`,
          ar: `شركة الشحن مقدرتش توصّل الطلب ${order.id} — ${rawStatus}. حالة الطلب زي ما هي والمخزون لسه محجوز.`,
        },
        link: `/admin/orders/${order.id}`,
      });
    }
  }

  if (targetStatus) {
    await syncStockForStatus(order, order.status, targetStatus).catch((error) =>
      console.error("[courier] stock sync failed", order.id, error)
    );
    await sendStatusUpdateEmail(next, targetStatus).catch(() => false);
    await appendNotification({
      type: targetStatus === "returned" ? "return" : "status",
      title: {
        en: `Courier update: order ${order.id} — ${targetStatus}`,
        ar: `تحديث من شركة الشحن: الطلب ${order.id} — ${rawStatus}`,
      },
      link: `/admin/orders/${order.id}`,
    });
    fireAutomationEvent("order.status_changed", {
      from: order.status,
      to: targetStatus,
      courierStatus: mapped,
      ...orderEventData(next),
    });
    if (targetStatus === "delivered" && !next.reviewRequestedAt && next.mode !== "demo") {
      const sent = await sendReviewRequestEmail(next).catch(() => false);
      if (sent) {
        await updateOrder(next.id, { reviewRequestedAt: new Date().toISOString() }).catch(
          () => null
        );
      }
    }
  }

  return NextResponse.json({
    ok: true,
    orderId: order.id,
    mapped,
    status: targetStatus,
    orderStatus: next.status,
  });
}
