import type { Order } from "@/lib/orders/types";

/**
 * Courier-company integration layer — ready for whichever company the
 * store contracts with. Three channels, all optional and env-gated:
 *
 * 1. Manual handoff sheet (Excel download / WhatsApp text) — always works.
 * 2. Outbound webhook: when an order is handed to the courier we POST the
 *    shipment JSON to COURIER_WEBHOOK_URL (Bearer COURIER_API_KEY if set).
 * 3. Inbound webhook: the courier POSTs status updates to
 *    /api/webhooks/courier with header `x-courier-secret` =
 *    COURIER_INBOUND_SECRET; statuses map onto our order flow.
 */

export type CourierMappedStatus =
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "failed"
  | "returned"
  | "unknown";

export function mapCourierStatus(raw: string): CourierMappedStatus {
  const s = raw.toLowerCase();
  if (/(delivered|تم التسليم|completed|success)/.test(s)) return "delivered";
  if (/(out for delivery|في الطريق|on the way|مع المندوب)/.test(s))
    return "out_for_delivery";
  if (/(return|مرتجع|راجع|رجوع)/.test(s)) return "returned";
  if (/(fail|تعذر|refused|no answer|مغلق|unreachable)/.test(s)) return "failed";
  if (/(transit|picked|استلم|شحن|shipped|in progress)/.test(s)) return "in_transit";
  return "unknown";
}

export function shipmentPayload(order: Order) {
  return {
    event: "shipment.created",
    orderId: order.id,
    customer: {
      name: `${order.customer.first} ${order.customer.last}`.trim(),
      phone: order.customer.phone,
      email: order.customer.email,
    },
    address: {
      address: order.customer.address,
      city: order.customer.city,
      governorate: order.customer.governorate,
      postal: order.customer.postal,
    },
    items: order.items.map((item) => ({
      name: item.name.en,
      size: item.size,
      color: item.color.en,
      qty: item.qty,
    })),
    payment: order.payment,
    collectAmount: order.payment === "cod" ? order.total : 0,
    total: order.total,
    delivery: order.delivery,
    note: order.note,
    shipment: order.shipment ?? null,
    status: order.status,
  };
}

export async function sendCourierWebhook(order: Order): Promise<boolean> {
  const url = process.env.COURIER_WEBHOOK_URL?.trim();
  if (!url) return false;
  try {
    const key = process.env.COURIER_API_KEY?.trim();
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify(shipmentPayload(order)),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[courier] webhook failed", res.status, order.id);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[courier] webhook error", order.id, error);
    return false;
  }
}
