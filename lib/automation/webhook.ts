import { after } from "next/server";
import { getCatalogState } from "@/lib/catalog/store";

/**
 * Outgoing automation events (owner chain) — POSTs a JSON event to the
 * dashboard-configured URL (Make / n8n / Zapier / a WhatsApp provider…)
 * so one TARVO event can trigger the next step in their tool:
 *
 *   order.created        → e.g. send WhatsApp confirmation, add to sheet
 *   order.status_changed → e.g. shipped message with tracking number
 *   newsletter.subscribed
 *   review.created
 *
 * Fire-and-forget via `after()` so shoppers/owner actions never wait on
 * the receiver. No URL configured = silently skipped (zero cost).
 */

export type AutomationEvent =
  | "order.created"
  | "order.status_changed"
  | "newsletter.subscribed"
  | "review.created"
  | "webhook.test";

async function deliver(
  url: string,
  secret: string,
  event: AutomationEvent,
  data: unknown
): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-tarvo-event": event,
        ...(secret ? { "x-tarvo-secret": secret } : {}),
      },
      body: JSON.stringify({
        event,
        at: new Date().toISOString(),
        store: "TARVO",
        data,
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      console.error("[automation] webhook failed", event, res.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[automation] webhook error", event, error);
    return false;
  }
}

/** Queue an event (runs after the response; safe to call un-awaited). */
export function fireAutomationEvent(event: AutomationEvent, data: unknown): void {
  after(async () => {
    const state = await getCatalogState().catch(() => null);
    const url = state?.settings?.automationWebhookUrl?.trim();
    if (!url) return;
    await deliver(url, state?.settings?.automationWebhookSecret?.trim() ?? "", event, data);
  });
}

/** Synchronous test delivery for the dashboard "send test" button. */
export async function sendAutomationTest(): Promise<
  { ok: boolean; status?: number; configured: boolean }
> {
  const state = await getCatalogState().catch(() => null);
  const url = state?.settings?.automationWebhookUrl?.trim();
  if (!url) return { ok: false, configured: false };
  const ok = await deliver(
    url,
    state?.settings?.automationWebhookSecret?.trim() ?? "",
    "webhook.test",
    { message: "This is a TARVO automation test event." }
  );
  return { ok, configured: true };
}

/** Compact, automation-friendly order summary (no internal accounting). */
export function orderEventData(order: {
  id: string;
  status: string;
  total: number;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  codFee: number;
  payment: string;
  paymentStatus: string;
  delivery: string;
  promo?: string;
  createdAt: string;
  lang?: string;
  customer: { first: string; last: string; phone: string; email: string; city: string; governorate: string };
  items: Array<{ id: string; name: { ar: string; en: string }; size: string; color: { ar: string; en: string }; qty: number; price: number }>;
  shipment?: { carrier?: string; trackingNumber?: string; trackingUrl?: string } | null;
  risk?: { level: string; flags: string[] } | null;
  returnInfo?: { reason: string; note?: string } | null;
  whatsappOptIn?: boolean;
}) {
  return {
    orderId: order.id,
    status: order.status,
    total: order.total,
    subtotal: order.subtotal,
    discount: order.discount,
    deliveryFee: order.deliveryFee,
    codFee: order.codFee,
    collectAmount: order.payment === "cod" ? order.total : 0,
    payment: order.payment,
    paymentStatus: order.paymentStatus,
    delivery: order.delivery,
    promo: order.promo ?? "",
    createdAt: order.createdAt,
    lang: order.lang ?? "ar",
    whatsappOptIn: order.whatsappOptIn === true,
    customer: order.customer,
    items: order.items.map((i) => ({
      id: i.id,
      nameAr: i.name.ar,
      nameEn: i.name.en,
      size: i.size,
      colorAr: i.color.ar,
      colorEn: i.color.en,
      qty: i.qty,
      price: i.price,
    })),
    shipment: order.shipment ?? null,
    risk: order.risk ? { level: order.risk.level, flags: order.risk.flags } : null,
    returnReason: order.returnInfo?.reason ?? null,
  };
}
