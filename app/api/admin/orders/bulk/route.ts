import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { appendAudit, getOrder, updateOrder } from "@/lib/orders/store";
import { sendStatusUpdateEmail } from "@/lib/orders/email";
import { attachCourierBooking, sendCourierWebhook } from "@/lib/courier";
import { appendNotification } from "@/lib/notifications/store";
import { fireAutomationEvent, orderEventData } from "@/lib/automation/webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/**
 * Bulk handoff: mark a batch of "being prepared" orders as handed to the
 * courier company in one action. Each order gets the carrier + per-order
 * shipping cost, an optional tracking number (one per selected order, in
 * request order), a shipped email to the customer, and an outbound
 * courier webhook when COURIER_WEBHOOK_URL is configured.
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  let body: {
    ids?: unknown;
    carrier?: unknown;
    cost?: unknown;
    trackingNumbers?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const idsRaw = Array.isArray(body.ids) ? body.ids : [];
  const ids = [
    ...new Set(
      idsRaw
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim().toUpperCase())
        .filter(Boolean)
    ),
  ].slice(0, 100);
  const carrier =
    typeof body.carrier === "string" ? body.carrier.trim().slice(0, 80) : "";
  const cost = Math.max(
    0,
    Math.min(1000000, round2(Number(body.cost) || 0))
  );
  const trackingNumbers = Array.isArray(body.trackingNumbers)
    ? body.trackingNumbers.map((v) =>
        typeof v === "string" ? v.trim().slice(0, 80) : ""
      )
    : [];

  if (ids.length === 0 || !carrier) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const updated: string[] = [];
  const skipped: Array<{ id: string; reason: string }> = [];

  for (let i = 0; i < ids.length; i += 1) {
    const id = ids[i];
    const order = await getOrder(id);
    if (!order) {
      skipped.push({ id, reason: "not_found" });
      continue;
    }
    if (order.status !== "packed") {
      skipped.push({ id, reason: `status_${order.status}` });
      continue;
    }
    const shipment = {
      carrier,
      trackingNumber:
        trackingNumbers[i] || order.shipment?.trackingNumber || "",
      trackingUrl: order.shipment?.trackingUrl || "",
      cost,
    };
    const next = await updateOrder(order.id, { status: "shipped", shipment });
    if (!next) {
      skipped.push({ id, reason: "not_found" });
      continue;
    }
    const booked = await attachCourierBooking(next);
    await sendStatusUpdateEmail(booked, "shipped").catch(() => false);
    await sendCourierWebhook(booked).catch(() => false);
    fireAutomationEvent("order.status_changed", {
      from: "packed",
      to: "shipped",
      ...orderEventData(booked),
    });
    updated.push(order.id);
  }

  if (updated.length > 0) {
    await appendAudit({
      action: "bulk_handoff",
      orders: updated,
      carrier,
      cost,
    });
    await appendNotification({
      type: "handoff",
      title: {
        en: `${updated.length} order(s) handed to ${carrier}`,
        ar: `تم تسليم ${updated.length} طلب لشركة الشحن ${carrier}`,
      },
      link: "/admin/orders",
    });
  }

  return NextResponse.json({ ok: true, updated, skipped });
}
