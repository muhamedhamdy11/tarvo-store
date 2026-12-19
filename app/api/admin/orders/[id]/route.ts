import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { getAccountingState, saveAccountingState } from "@/lib/accounting/store";
import { appendNotification } from "@/lib/notifications/store";
import { attachCourierBooking, sendCourierWebhook } from "@/lib/courier";
import {
  appendAudit,
  getOrder,
  isOrderStatus,
  updateOrder,
} from "@/lib/orders/store";
import {
  sendOrderEmails,
  sendReviewRequestEmail,
  sendStatusUpdateEmail,
} from "@/lib/orders/email";
import {
  RETURN_REASONS,
  type OrderReturnInfo,
  type ReturnReason,
} from "@/lib/orders/types";
import { RETURN_REASON_COPY } from "@/lib/orders/protection";
import { fireAutomationEvent, orderEventData } from "@/lib/automation/webhook";
import { syncStockForStatus } from "@/lib/orders/stock";
import type { OrderStatus } from "@/lib/orders/types";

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

  let body: { status?: unknown; resend?: unknown; collect?: unknown; confirmWalletTransfer?: unknown; accountId?: unknown; shipment?: unknown; customer?: unknown; note?: unknown; returnReason?: unknown; returnNote?: unknown };
  try {
    body = (await request.json()) as { status?: unknown; resend?: unknown; collect?: unknown; confirmWalletTransfer?: unknown; accountId?: unknown; shipment?: unknown; customer?: unknown; note?: unknown; returnReason?: unknown; returnNote?: unknown };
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

  if (body.confirmWalletTransfer) {
    if (order.payment !== "wallet" || order.mode !== "manual") {
      return NextResponse.json({ ok: false, code: "not_wallet_transfer" }, { status: 400 });
    }
    if (order.paymentStatus === "paid") {
      return NextResponse.json({ ok: false, code: "already_paid" }, { status: 400 });
    }
    if (order.status === "cancelled" || order.status === "returned") {
      return NextResponse.json({ ok: false, code: "order_closed" }, { status: 400 });
    }
    const accState = await getAccountingState();
    const wanted = typeof body.accountId === "string" ? body.accountId : "";
    const accountId = accState.accounts.some((a) => a.id === wanted)
      ? wanted
      : accState.accounts[0]?.id ?? "acc-cash";
    const now = new Date().toISOString();
    const next = await updateOrder(order.id, {
      paymentStatus: "paid",
      collectedAt: now,
      collectedAmount: order.total,
    });
    if (!next) {
      return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
    }
    accState.entries.unshift({
      id: `ent-wallet-${order.id}`,
      accountId,
      direction: "in",
      amount: order.total,
      category: order.lang === "ar" ? "تحويل محفظة اتصالات كاش" : "Etisalat Cash wallet transfer",
      date: now.slice(0, 10),
      note: order.id,
    });
    await saveAccountingState(accState).catch((e) =>
      console.error("[orders] wallet treasury save failed", e)
    );
    await appendAudit({ action: "confirm_wallet", order: order.id, amount: order.total, accountId });
    await appendNotification({
      type: "collection",
      title: {
        en: `Wallet transfer confirmed for order ${order.id} — ${order.total} EGP`,
        ar: `تم تأكيد تحويل المحفظة للأوردر ${order.id} — ${order.total} ج.م`,
      },
      link: `/admin/orders/${order.id}`,
    });
    return NextResponse.json({ ok: true, order: next, paid: true });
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

  let returnInfo: OrderReturnInfo | undefined;
  if (status === "returned") {
    const reason = RETURN_REASONS.includes(body.returnReason as ReturnReason)
      ? (body.returnReason as ReturnReason)
      : "other";
    const note =
      typeof body.returnNote === "string" ? body.returnNote.trim().slice(0, 300) : "";
    returnInfo = { reason, ...(note ? { note } : {}), at: new Date().toISOString() };
  }

  const next = await updateOrder(order.id, {
    status,
    ...(shipment ? { shipment } : {}),
    ...(returnInfo ? { returnInfo } : {}),
  });
  if (!next) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  // Stock symmetry across lifecycle changes (cancelled/returned release stock).
  if (changed) {
    await syncStockForStatus(order, order.status, status).catch((error) =>
      console.error("[orders] stock restore failed", order.id, error)
    );
  }

  // When handing the order to the courier, book the shipment with the
  // configured provider (if any) so the tracking number is saved before the
  // customer email goes out. Never blocks the status change on failure.
  let current = next;
  if (changed && status === "shipped") {
    current = await attachCourierBooking(next);
  }

  let emailed = false;
  if (
    changed &&
    (status === "packed" ||
      status === "shipped" ||
      status === "in_transit" ||
      status === "delivered" ||
      status === "returned" ||
      status === "cancelled")
  ) {
    emailed = await sendStatusUpdateEmail(current, status);
  }

  if (changed && status === "shipped") {
    await sendCourierWebhook(current).catch(() => false);
  }

  // Automatic review invite — once, when the order is first marked delivered.
  let reviewRequested = false;
  if (changed && status === "delivered" && !current.reviewRequestedAt && current.mode !== "demo") {
    const sent = await sendReviewRequestEmail(current);
    if (sent) {
      reviewRequested = true;
      await updateOrder(current.id, { reviewRequestedAt: new Date().toISOString() }).catch(
        () => null
      );
      current = { ...current, reviewRequestedAt: new Date().toISOString() };
    }
  }

  await appendAudit({
    action: "status",
    order: order.id,
    from: order.status,
    to: status,
    emailed,
    ...(returnInfo ? { returnReason: returnInfo.reason } : {}),
    ...(reviewRequested ? { reviewRequested: true } : {}),
  });

  if (changed) {
    const STATUS_AR: Record<string, string> = {
      new: "تم استلام الطلب",
      packed: "قيد التجهيز عندنا",
      shipped: "مستلم من المندوب",
      in_transit: "في الطريق",
      delivered: "تم التسليم",
      returned: "مرتجع",
      cancelled: "تم الإلغاء",
    };
    const STATUS_EN: Record<string, string> = {
      new: "received",
      packed: "being prepared",
      shipped: "picked up by the courier",
      in_transit: "on the way",
      delivered: "delivered",
      returned: "returned",
      cancelled: "cancelled",
    };
    await appendNotification({
      type: status === "returned" ? "return" : "status",
      title: {
        en: `Order ${order.id} is now ${STATUS_EN[status] ?? status}`,
        ar: `الطلب ${order.id} بقى: ${STATUS_AR[status] ?? status}`,
      },
      body: returnInfo
        ? `${RETURN_REASON_COPY[returnInfo.reason]?.ar ?? returnInfo.reason}${returnInfo.note ? ` · ${returnInfo.note}` : ""}`
        : undefined,
      link: `/admin/orders/${order.id}`,
    });
    fireAutomationEvent("order.status_changed", {
      from: order.status,
      to: status,
      ...(returnInfo ? { returnReason: returnInfo.reason } : {}),
      ...orderEventData(current),
    });
  }

  return NextResponse.json({ ok: true, order: current, emailed, reviewRequested });
}
