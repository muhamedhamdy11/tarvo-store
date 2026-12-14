import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { getAccountingState, saveAccountingState } from "@/lib/accounting/store";
import { appendNotification } from "@/lib/notifications/store";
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

  let body: { status?: unknown; resend?: unknown; collect?: unknown; accountId?: unknown };
  try {
    body = (await request.json()) as { status?: unknown; resend?: unknown; collect?: unknown; accountId?: unknown };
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

  if (!isOrderStatus(body.status)) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const status = body.status;
  const changed = status !== order.status;
  const next = await updateOrder(order.id, { status });
  if (!next) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  let emailed = false;
  if (
    changed &&
    (status === "shipped" || status === "delivered" || status === "cancelled")
  ) {
    emailed = await sendStatusUpdateEmail(next, status);
  }

  await appendAudit({ action: "status", order: order.id, from: order.status, to: status, emailed });

  if (changed) {
    await appendNotification({
      type: "status",
      title: {
        en: `Order ${order.id} is now ${status}`,
        ar: `حالة الطلب ${order.id} بقت ${status}`,
      },
      link: `/admin/orders/${order.id}`,
    });
  }

  return NextResponse.json({ ok: true, order: next, emailed });
}
