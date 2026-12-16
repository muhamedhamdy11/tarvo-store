import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { appendAudit, listOrders, updateOrder } from "@/lib/orders/store";
import {
  getAccountingState,
  saveAccountingState,
} from "@/lib/accounting/store";
import { appendNotification } from "@/lib/notifications/store";
import { reconcileStatement } from "@/lib/orders/settlement";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** Current treasury accounts + COD still waiting to be collected. */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const [orders, accounting] = await Promise.all([
    listOrders(2000),
    getAccountingState(),
  ]);
  const preview = reconcileStatement("", orders);
  return NextResponse.json({
    ok: true,
    accounts: accounting.accounts.map((a) => ({ id: a.id, name: a.name })),
    outstanding: preview.outstanding,
    outstandingTotal: preview.outstandingTotal,
  });
}

/**
 * POST body:
 *   { text: string }                                  → reconciliation preview
 *   { apply: true, orderIds: string[], amounts?, accountId? } → record COD collections
 *
 * Applying only touches orders that are COD, delivered and not collected yet,
 * with an amount matching the order total. It creates one treasury "in"
 * entry per order (same as the single-order Collect button) and one summary
 * notification, so a whole courier statement lands in the books in a click.
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  let body: {
    text?: unknown;
    apply?: unknown;
    orderIds?: unknown;
    amounts?: unknown;
    accountId?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const orders = await listOrders(2000);

  if (body.apply !== true) {
    const text = typeof body.text === "string" ? body.text.slice(0, 200_000) : "";
    if (!text.trim()) {
      return NextResponse.json({ ok: false, code: "empty" }, { status: 400 });
    }
    const reconciliation = reconcileStatement(text, orders);
    return NextResponse.json({ ok: true, reconciliation });
  }

  if (!Array.isArray(body.orderIds)) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  const ids = [
    ...new Set(
      body.orderIds
        .filter((id): id is string => typeof id === "string")
        .map((id) => id.trim().toUpperCase())
        .filter(Boolean)
    ),
  ].slice(0, 500);
  if (ids.length === 0) {
    return NextResponse.json({ ok: false, code: "empty" }, { status: 400 });
  }

  const amountsRaw =
    body.amounts && typeof body.amounts === "object"
      ? (body.amounts as Record<string, unknown>)
      : null;

  const accounting = await getAccountingState();
  const wanted = typeof body.accountId === "string" ? body.accountId : "";
  const accountId = accounting.accounts.some((a) => a.id === wanted)
    ? wanted
    : accounting.accounts[0]?.id ?? "acc-cash";
  const accountName =
    accounting.accounts.find((a) => a.id === accountId)?.name ?? accountId;

  const byId = new Map(orders.map((o) => [o.id.toUpperCase(), o]));
  const now = new Date().toISOString();
  const date = now.slice(0, 10);
  const applied: Array<{ orderId: string; amount: number }> = [];
  const skipped: Array<{ orderId: string; reason: string }> = [];

  for (const id of ids) {
    const order = byId.get(id);
    if (!order) {
      skipped.push({ orderId: id, reason: "not_found" });
      continue;
    }
    if (order.mode === "demo") {
      skipped.push({ orderId: id, reason: "demo" });
      continue;
    }
    if (order.payment !== "cod") {
      skipped.push({ orderId: id, reason: "not_cod" });
      continue;
    }
    if (order.status !== "delivered") {
      skipped.push({ orderId: id, reason: "not_delivered" });
      continue;
    }
    if (order.collectedAt) {
      skipped.push({ orderId: id, reason: "already_collected" });
      continue;
    }
    if (amountsRaw && amountsRaw[order.id] !== undefined) {
      const amount = Number(amountsRaw[order.id]);
      if (!Number.isFinite(amount) || Math.abs(amount - order.total) > 0.01) {
        skipped.push({ orderId: id, reason: "amount_mismatch" });
        continue;
      }
    }

    const next = await updateOrder(order.id, {
      collectedAt: now,
      collectedAmount: order.total,
    });
    if (!next) {
      skipped.push({ orderId: id, reason: "update_failed" });
      continue;
    }
    const entryId = `ent-collect-${order.id}`;
    if (!accounting.entries.some((e) => e.id === entryId)) {
      accounting.entries.unshift({
        id: entryId,
        accountId,
        direction: "in",
        amount: order.total,
        category: order.lang === "ar" ? "تحصيل عند الاستلام" : "COD collection",
        date,
        note: order.id,
      });
    }
    await appendAudit({
      action: "collect",
      order: order.id,
      amount: order.total,
      accountId,
      via: "settlement",
    });
    applied.push({ orderId: order.id, amount: order.total });
  }

  if (applied.length > 0) {
    await saveAccountingState(accounting).catch((error) =>
      console.error("[settlements] treasury save failed", error)
    );
    const appliedTotal = round2(applied.reduce((n, a) => n + a.amount, 0));
    await appendNotification({
      type: "collection",
      title: {
        en: `COD statement reconciled — ${applied.length} orders, ${appliedTotal} EGP collected`,
        ar: `تم تسجيل تحصيل ${applied.length} أوردر من كشف الشحن — ${appliedTotal} ج.م`,
      },
      body:
        langSafeAccount(accountName) +
        (skipped.length ? ` · ${skipped.length} ${"اتخطّوا"}` : ""),
      link: "/admin/settlements",
    });
  }

  return NextResponse.json({
    ok: true,
    appliedCount: applied.length,
    appliedTotal: round2(applied.reduce((n, a) => n + a.amount, 0)),
    accountId,
    skipped,
  });
}

function langSafeAccount(name: string): string {
  return `الحساب: ${name}`;
}
