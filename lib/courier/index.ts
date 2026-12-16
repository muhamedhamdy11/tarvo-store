import { updateOrder } from "@/lib/orders/store";
import type { Order } from "@/lib/orders/types";

/**
 * Courier-company integration layer — ready for whichever company the
 * store contracts with. Four channels, all optional and env-gated:
 *
 * 1. Manual handoff sheet (Excel download / WhatsApp text) — always works.
 * 2. Courier booking adapter: when an order is handed to the courier
 *    ("shipped"), create the shipment with the provider and save its
 *    tracking number on the order automatically. Providers:
 *      • custom  — COURIER_CREATE_SHIPMENT_URL (+ COURIER_API_KEY Bearer)
 *      • bosta   — BOSTA_API_KEY (optionally COURIER_PROVIDER=bosta)
 *      • mylerz  — MYLERZ_API_KEY (optionally COURIER_PROVIDER=mylerz)
 *    The custom endpoint is the safest bet: point it at a Make/n8n/Zapier
 *    webhook or your account manager's API and return a tracking number.
 * 3. Outbound webhook: on handoff we POST the shipment JSON to
 *    COURIER_WEBHOOK_URL (Bearer COURIER_API_KEY if set) — handy as a
 *    notification/automation hook even without a booking adapter.
 * 4. Inbound webhook: the courier POSTs status updates to
 *    /api/webhooks/courier with header `x-courier-secret` =
 *    COURIER_INBOUND_SECRET; statuses map onto our order flow.
 *
 * Booking failures never block the order status change — the owner can
 * still add the tracking number manually from the order page.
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

// ── Booking adapters ───────────────────────────────────────────────────────

export type CourierBookingResult = {
  ok: boolean;
  provider: string;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  error?: string;
};

/** Which booking adapter is active, if any. */
export function courierProvider(): string {
  const explicit = process.env.COURIER_PROVIDER?.trim().toLowerCase();
  if (explicit) return explicit;
  if (process.env.COURIER_CREATE_SHIPMENT_URL?.trim()) return "custom";
  if (process.env.BOSTA_API_KEY?.trim()) return "bosta";
  if (process.env.MYLERZ_API_KEY?.trim()) return "mylerz";
  return "";
}

const TRACKING_KEYS = [
  "trackingNumber",
  "tracking_number",
  "trackingNo",
  "tracking_no",
  "tracking",
  "awb",
  "awbNumber",
  "awb_number",
  "waybill",
  "waybillNumber",
  "barcode",
  "barCode",
];
const TRACKING_URL_KEYS = ["trackingUrl", "tracking_url", "trackUrl", "track_url"];
const CARRIER_KEYS = ["carrier", "carrierName", "provider", "courier"];

function findString(
  input: unknown,
  keys: string[],
  depth = 0
): string | undefined {
  if (!input || typeof input !== "object" || depth > 4) return undefined;
  if (Array.isArray(input)) {
    for (const item of input) {
      const found = findString(item, keys, depth + 1);
      if (found) return found;
    }
    return undefined;
  }
  const obj = input as Record<string, unknown>;
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  for (const value of Object.values(obj)) {
    if (value && typeof value === "object") {
      const found = findString(value, keys, depth + 1);
      if (found) return found;
    }
  }
  return undefined;
}

function extractBooking(
  data: unknown,
  provider: string,
  carrier: string
): CourierBookingResult {
  const trackingNumber = findString(data, TRACKING_KEYS);
  const trackingUrl = findString(data, TRACKING_URL_KEYS);
  if (!trackingNumber && !trackingUrl) {
    return { ok: false, provider, error: "no_tracking_in_response" };
  }
  return {
    ok: true,
    provider,
    carrier: findString(data, CARRIER_KEYS) ?? carrier,
    ...(trackingNumber ? { trackingNumber } : {}),
    ...(trackingUrl ? { trackingUrl } : {}),
  };
}

async function bookCustom(order: Order): Promise<CourierBookingResult> {
  const url = process.env.COURIER_CREATE_SHIPMENT_URL?.trim() ?? "";
  if (!url) return { ok: false, provider: "custom", error: "not_configured" };
  const key = process.env.COURIER_API_KEY?.trim();
  const carrier = process.env.COURIER_NAME?.trim() || "Courier";
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify(shipmentPayload(order)),
      signal: AbortSignal.timeout(10000),
    });
    const data = (await res.json().catch(() => null)) as unknown;
    if (!res.ok) {
      return { ok: false, provider: "custom", error: `http_${res.status}` };
    }
    return extractBooking(data, "custom", carrier);
  } catch (error) {
    console.error("[courier] custom booking error", order.id, error);
    return { ok: false, provider: "custom", error: "network" };
  }
}

async function bookBosta(order: Order): Promise<CourierBookingResult> {
  const key = process.env.BOSTA_API_KEY?.trim();
  if (!key) return { ok: false, provider: "bosta", error: "not_configured" };
  const base = (
    process.env.BOSTA_API_BASE?.trim() || "https://api.bosta.co/api/v2"
  ).replace(/\/+$/, "");
  const pieces = order.items.reduce((n, item) => n + item.qty, 0);
  const description = order.items
    .map((i) => `${i.name.en} ${i.size} ${i.color.en}`)
    .join(", ")
    .slice(0, 200);
  const body = {
    type: 10,
    cod: order.payment === "cod" ? order.total : 0,
    businessReference: order.id,
    notes: order.note || "",
    specs: {
      packageDetails: { itemsCount: pieces, description },
    },
    receiver: {
      firstName: order.customer.first,
      lastName: order.customer.last,
      phone: order.customer.phone,
      email: order.customer.email,
    },
    dropOffAddress: {
      city: { name: order.customer.city },
      district: { name: order.customer.governorate },
      firstLine: order.customer.address,
      ...(order.customer.postal ? { postalCode: order.customer.postal } : {}),
    },
  };
  try {
    const res = await fetch(`${base}/deliveries`, {
      method: "POST",
      headers: {
        Authorization: key,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    const data = (await res.json().catch(() => null)) as unknown;
    if (!res.ok) {
      console.error("[courier] bosta booking failed", res.status, order.id);
      return { ok: false, provider: "bosta", error: `http_${res.status}` };
    }
    const extracted = extractBooking(data, "bosta", "Bosta");
    if (extracted.ok && !extracted.trackingUrl && extracted.trackingNumber) {
      extracted.trackingUrl = `https://track.bosta.co/track/${encodeURIComponent(
        extracted.trackingNumber
      )}`;
    }
    return extracted;
  } catch (error) {
    console.error("[courier] bosta booking error", order.id, error);
    return { ok: false, provider: "bosta", error: "network" };
  }
}

async function bookMylerz(order: Order): Promise<CourierBookingResult> {
  const key = process.env.MYLERZ_API_KEY?.trim();
  if (!key) return { ok: false, provider: "mylerz", error: "not_configured" };
  const base = (
    process.env.MYLERZ_API_BASE?.trim() || "https://integration.mylerz.net"
  ).replace(/\/+$/, "");
  const path = process.env.MYLERZ_CREATE_ORDER_PATH?.trim() || "/api/Client/CreateOrder";
  const pieces = order.items.reduce((n, item) => n + item.qty, 0);
  const description = order.items
    .map((i) => `${i.name.en} ${i.size}`)
    .join(", ")
    .slice(0, 200);
  // Field names follow Mylerz's integration sheet; adjust via env if their
  // account manager supplies a warehouse-specific payload.
  const body = {
    OrderReference: order.id,
    CustomerName: `${order.customer.first} ${order.customer.last}`.trim(),
    CustomerMobile: order.customer.phone,
    CustomerEmail: order.customer.email,
    CustomerAddress: order.customer.address,
    CustomerCity: order.customer.city,
    CustomerGovernorate: order.customer.governorate,
    CustomerPostalCode: order.customer.postal,
    OrderValue: order.total,
    CODValue: order.payment === "cod" ? order.total : 0,
    PiecesCount: pieces,
    Description: description,
    Notes: order.note || "",
  };
  try {
    const res = await fetch(`${base}${path.startsWith("/") ? path : `/${path}`}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    const data = (await res.json().catch(() => null)) as unknown;
    if (!res.ok) {
      console.error("[courier] mylerz booking failed", res.status, order.id);
      return { ok: false, provider: "mylerz", error: `http_${res.status}` };
    }
    return extractBooking(data, "mylerz", "Mylerz");
  } catch (error) {
    console.error("[courier] mylerz booking error", order.id, error);
    return { ok: false, provider: "mylerz", error: "network" };
  }
}

export async function bookCourierShipment(
  order: Order
): Promise<CourierBookingResult> {
  const provider = courierProvider();
  if (!provider) return { ok: false, provider: "", error: "not_configured" };
  if (provider === "bosta") return bookBosta(order);
  if (provider === "mylerz") return bookMylerz(order);
  return bookCustom(order);
}

/**
 * Called when an order is handed to the courier. If a booking provider is
 * configured and the order has no tracking number yet, book it and save
 * the returned tracking details on the order. Never throws.
 */
export async function attachCourierBooking(order: Order): Promise<Order> {
  if (order.shipment?.trackingNumber) return order;
  if (!courierProvider()) return order;
  try {
    const booking = await bookCourierShipment(order);
    if (!booking.ok) {
      if (booking.error !== "not_configured") {
        console.error("[courier] booking failed", order.id, booking.error);
      }
      return order;
    }
    const shipment = {
      carrier: order.shipment?.carrier || booking.carrier || booking.provider,
      trackingNumber: booking.trackingNumber ?? order.shipment?.trackingNumber ?? "",
      trackingUrl: booking.trackingUrl ?? order.shipment?.trackingUrl ?? "",
      ...(order.shipment?.cost !== undefined ? { cost: order.shipment.cost } : {}),
    };
    const updated = await updateOrder(order.id, { shipment }).catch((error) => {
      console.error("[courier] save tracking failed", order.id, error);
      return null;
    });
    return updated ?? order;
  } catch (error) {
    console.error("[courier] unexpected booking error", order.id, error);
    return order;
  }
}
