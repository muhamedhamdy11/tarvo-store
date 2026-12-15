import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { getAccountingState, saveAccountingState } from "@/lib/accounting/store";
import { appendNotification } from "@/lib/notifications/store";
import { sendCourierWebhook } from "@/lib/courier";
import {
  appendAudit,
  getOrder,
  isOrderStatus,
  updateOrder,
} from "@/lib/orders/store";
import {
  sendOrderEmails,
  sendStatusUpdateEmail,
} from "@/lib/orders/email";
import { fireAutomationEvent, orderEventData } from "@/lib/automation/webhook";
import { getCatalogState, saveCatalogState } from "@/lib/catalog/store";
import { adjustProductStock } from "@/lib/data";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await getOrder(id);
  if (!order) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  let body: { status?: unknown; resend?: unknown; collect?: unknown; accountId?: unknown; shipment?: unknown; customer?: unknown; note?: unknown };
  try {
    body = (await request.json()) as { status?: unknown; resend?: unknown; collect?: unknown; accountId?: unknown; shipment?: unknown; customer?: unknown; note?: unknown };
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  if (body.resend) {
    const result = await sendOrderEmails(order);
    const next = await updateOrder(order.id, { emails: result });
    await appendAudit({
      action: "resend",
      order: order.id,
      customer: result.customer,
      owner: result.owner,
    });
    return NextResponse.json({
      ok: true,
      emailed: result.customer,
      order: next,
    });
  }

  if (body.collect) {
    if (order.payment !== "cod" || order.status !== "delivered") {
      return NextResponse.json({ ok: false, code: "not_collectable" }, { status: 400 });
    }
    if (order.collectedAt) {
      return NextResponse.json({ ok: false, code: "already_collected" }, { status: 400 });
    }
    const accState = await getAccountingState();
    const wanted = typeof body.accountId === "string" ? body.accountId : "";
    const accountId = accState.accounts.some((a) => a.id === wanted)
      ? wanted
      : accState.accounts[0]?.id ?? "acc-cash";
    const now = new Date().toISOString();
    const next = await updateOrder(order.id, {
      collectedAt: now,
      collectedAmount: order.total,
    });
    accState.entries.unshift({
      id: `ent-collect-${order.id}`,
      accountId,
      direction: "in",
      amount: order.total,
      category: order.lang === "ar" ? "تحصيل عند الاستلام" : "COD collection",
      date: now.slice(0, 10),
      note: order.id,
    });
    await saveAccountingState(accState).catch((e) =>
      console.error("[orders] collect treasury save failed", e)
    );
    await appendAudit({ action: "collect", order: order.id, amount: order.total, accountId });
    await appendNotification({
      type: "collection",
      title: {
        en: `Cash collected for order ${order.id} — ${order.total} EGP`,
        ar: `تم تحصيل كاش الأوردر ${order.id} — ${order.total} ج.م`,
      },
      link: `/admin/orders/${order.id}`,
    });
    return NextResponse.json({ ok: true, order: next, collected: true });
  }

  // Customer contact/address correction (admin edits the order in place).
  if (body.customer !== undefined) {
    const raw = body.customer as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") {
      return NextResponse.json({ ok: false, code: "invalid_customer" }, { status: 400 });
    }
    const cs = (v: unknown, max: number) =>
      typeof v === "string" ? v.trim().slice(0, max) : "";
    const customer = {
      first: cs(raw.first, 80),
      last: cs(raw.last, 80),
      email: cs(raw.email, 160),
      phone: cs(raw.phone, 30).replace(/[\s-]/g, ""),
      address: cs(raw.address, 300),
      city: cs(raw.city, 80),
      governorate: cs(raw.governorate, 80),
      postal: cs(raw.postal, 20),
    };
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;
    if (
      !customer.first ||
      !customer.last ||
      !customer.address ||
      !customer.city ||
      !customer.governorate ||
      !EMAIL_RE.test(customer.email) ||
      !PHONE_RE.test(customer.phone)
    ) {
      return NextResponse.json({ ok: false, code: "invalid_customer" }, { status: 400 });
    }
    const patch: { customer: typeof customer; note?: string } = { customer };
    if (typeof body.note === "string") patch.note = body.note.trim().slice(0, 500);
    const next = await updateOrder(order.id, patch);
    if (!next) {
      return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
    }
    await appendAudit({
      action: "customer_edit",
      order: order.id,
      phone: customer.phone,
      email: customer.email,
    });
    return NextResponse.json({ ok: true, order: next });
  }

  // Shipment details (courier / tracking) shown to the customer on tracking.
  let shipment:
    | { carrier: string; trackingNumber: string; trackingUrl: string; cost: number }
    | undefined;
  if (body.shipment !== undefined) {
    const raw = body.shipment as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") {
      return NextResponse.json({ ok: false, code: "invalid_shipment" }, { status: 400 });
    }
    const cleanShip = (v: unknown, max: number) =>
      typeof v === "string" ? v.trim().slice(0, max) : "";
    shipment = {
      carrier: cleanShip(raw.carrier, 80),
      trackingNumber: cleanShip(raw.trackingNumber, 80),
      trackingUrl: cleanShip(raw.trackingUrl, 300),
      cost: Math.max(
        0,
        Math.min(1000000, Math.round((Number(raw.cost) || 0) * 100) / 100)
      ),
    };
    if (shipment.trackingUrl && !/^https?:\/\//i.test(shipment.trackingUrl)) {
      return NextResponse.json({ ok: false, code: "invalid_shipment" }, { status: 400 });
    }
  }

  if (shipment && !isOrderStatus(body.status)) {
    const next = await updateOrder(order.id, { shipment });
    if (!next) {
      return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
    }
    await appendAudit({
      action: "shipment",
      order: order.id,
      carrier: shipment.carrier,
      trackingNumber: shipment.trackingNumber,
    });
    return NextResponse.json({ ok: true, order: next });
  }

  if (!isOrderStatus(body.status)) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const status = body.status;
  const changed = status !== order.status;
  const next = await updateOrder(order.id, {
    status,
    ...(shipment ? { shipment } : {}),
  });
  if (!next) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  // Stock symmetry: cancelling restores the reserved quantities, and
  // un-cancelling reserves them again. Other transitions don't touch stock.
  if (changed && (status === "cancelled" || order.status === "cancelled")) {
    const direction = status === "cancelled" ? 1 : -1;
    const state = await getCatalogState();
    const adj = adjustProductStock(
      state.products,
      order.items.map((i) => ({
        id: i.id,
        size: i.size,
        colorEn: i.color.en,
        colorHex: i.hex,
        qty: i.qty,
      })),
      direction as 1 | -1
    );
    if (adj.changed) {
      await saveCatalogState({ products: adj.products }).catch((error) =>
        console.error("[orders] stock restore failed", order.id, error)
      );
    }
  }

  let emailed = false;
  if (
    changed &&
    (status === "packed" ||
      status === "shipped" ||
      status === "delivered" ||
      status === "cancelled")
  ) {
    emailed = await sendStatusUpdateEmail(next, status);
  }

  if (changed && status === "shipped") {
    await sendCourierWebhook(next).catch(() => false);
  }

  await appendAudit({ action: "status", order: order.id, from: order.status, to: status, emailed });

  if (changed) {
    const STATUS_AR: Record<string, string> = {
      new: "تم استلام الطلب",
      packed: "قيد التجهيز عندنا",
      shipped: "مع شركة الشحن",
      delivered: "تم التسليم",
      cancelled: "تم الإلغاء",
    };
    const STATUS_EN: Record<string, string> = {
      new: "received",
      packed: "being prepared",
      shipped: "with the courier",
      delivered: "delivered",
      cancelled: "cancelled",
    };
    await appendNotification({
      type: "status",
      title: {
        en: `Order ${order.id} is now ${STATUS_EN[status] ?? status}`,
        ar: `الطلب ${order.id} بقى: ${STATUS_AR[status] ?? status}`,
      },
      link: `/admin/orders/${order.id}`,
    });
    fireAutomationEvent("order.status_changed", {
      from: order.status,
      to: status,
      ...orderEventData(next),
    });
  }

  return NextResponse.json({ ok: true, order: next, emailed });
}
