import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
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

  let body: { status?: unknown; resend?: unknown };
  try {
    body = (await request.json()) as { status?: unknown; resend?: unknown };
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

  return NextResponse.json({ ok: true, order: next, emailed });
}
