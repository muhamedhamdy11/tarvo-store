import { createHmac, timingSafeEqual } from "node:crypto";
import type { Order } from "@/lib/orders/types";

/**
 * Paymob Accept adapter (Egypt: cards + mobile wallets) — env-gated so the
 * checkout unlocks the moment the owner adds merchant keys:
 *
 *   PAYMOB_API_KEY
 *   PAYMOB_INTEGRATION_ID_CARD
 *   PAYMOB_INTEGRATION_ID_WALLET
 *   PAYMOB_IFRAME_ID
 *   PAYMOB_HMAC_SECRET          (for /api/webhooks/paymob)
 *
 * Flow: auth token → register order → payment key → redirect the customer
 * to the iframe (card) or wallet pay endpoint. A payment only counts as
 * paid when the signed webhook arrives and the amount matches the order.
 * Keys stay server-side; the browser only receives Paymob's redirect URL.
 */

const BASE = (
  process.env.PAYMOB_API_BASE?.trim() || "https://accept.paymob.com/api"
).replace(/\/+$/, "");

export type PaymobResult =
  | { ok: true; redirectUrl: string; paymobOrderId: number }
  | { ok: false; code: "not_configured" | "network" | "provider_error"; detail?: string };

export function paymobConfigured(method: "card" | "wallet"): boolean {
  const apiKey = process.env.PAYMOB_API_KEY?.trim();
  if (!apiKey) return false;
  if (method === "card") {
    return Boolean(
      process.env.PAYMOB_INTEGRATION_ID_CARD?.trim() && process.env.PAYMOB_IFRAME_ID?.trim()
    );
  }
  return Boolean(process.env.PAYMOB_INTEGRATION_ID_WALLET?.trim());
}

function cents(amount: number) {
  return Math.round(amount * 100);
}

async function jsonFetch(
  url: string,
  body: unknown
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { ok: res.ok, status: res.status, data };
}

/** Create the Paymob payment and return the URL to redirect the customer to. */
export async function createPaymobPayment(
  order: Order,
  method: "card" | "wallet"
): Promise<PaymobResult> {
  const apiKey = process.env.PAYMOB_API_KEY?.trim();
  const integrationId =
    method === "card"
      ? process.env.PAYMOB_INTEGRATION_ID_CARD?.trim()
      : process.env.PAYMOB_INTEGRATION_ID_WALLET?.trim();
  const iframeId = process.env.PAYMOB_IFRAME_ID?.trim();
  if (!apiKey || !integrationId || (method === "card" && !iframeId)) {
    return { ok: false, code: "not_configured" };
  }
  const amountCents = cents(order.total);

  try {
    // 1) Authentication token
    const auth = await jsonFetch(`${BASE}/auth/tokens`, { api_key: apiKey });
    const authToken = typeof auth.data?.token === "string" ? auth.data.token : "";
    if (!auth.ok || !authToken) {
      console.error("[paymob] auth failed", auth.status, JSON.stringify(auth.data).slice(0, 200));
      return { ok: false, code: "provider_error", detail: "auth" };
    }

    // 2) Register the order so the webhook can identify it.
    const reg = await jsonFetch(`${BASE}/ecommerce/orders`, {
      auth_token: authToken,
      delivery_needed: false,
      amount_cents: amountCents,
      currency: "EGP",
      merchant_order_id: order.id,
    });
    const paymobOrderId = Number(reg.data?.id);
    if (!reg.ok || !Number.isFinite(paymobOrderId) || paymobOrderId <= 0) {
      console.error("[paymob] order registration failed", reg.status, JSON.stringify(reg.data).slice(0, 200));
      return { ok: false, code: "provider_error", detail: "order" };
    }

    // 3) Payment key (billing data is required by Paymob even for cards).
    const customer = order.customer;
    const keyRes = await jsonFetch(`${BASE}/acceptance/payment_keys`, {
      auth_token: authToken,
      amount_cents: amountCents,
      expiration: 3600,
      order_id: paymobOrderId,
      integration_id: Number(integrationId),
      currency: "EGP",
      billing_data: {
        first_name: customer.first,
        last_name: customer.last,
        email: customer.email,
        phone_number: customer.phone,
        street: customer.address,
        building: "NA",
        floor: "NA",
        apartment: "NA",
        city: customer.city,
        state: customer.governorate,
        country: "EGY",
        postal_code: customer.postal || "00000",
      },
    });
    const paymentToken = typeof keyRes.data?.token === "string" ? keyRes.data.token : "";
    if (!keyRes.ok || !paymentToken) {
      console.error("[paymob] payment key failed", keyRes.status, JSON.stringify(keyRes.data).slice(0, 200));
      return { ok: false, code: "provider_error", detail: "payment_key" };
    }

    if (method === "card") {
      return {
        ok: true,
        paymobOrderId,
        redirectUrl: `${BASE}/acceptance/iframes/${encodeURIComponent(iframeId!)}?payment_token=${encodeURIComponent(paymentToken)}`,
      };
    }

    // 4) Mobile wallet: Paymob triggers the wallet payment and returns a redirect.
    const wallet = await jsonFetch(`${BASE}/acceptance/payments/pay`, {
      source: { identifier: customer.phone, subtype: "WALLET" },
      payment_token: paymentToken,
    });
    const redirectUrl =
      (typeof wallet.data?.redirect_url === "string" && wallet.data.redirect_url) ||
      (typeof wallet.data?.iframe_redirect_url === "string" && wallet.data.iframe_redirect_url) ||
      "";
    if (!wallet.ok || !redirectUrl) {
      console.error("[paymob] wallet pay failed", wallet.status, JSON.stringify(wallet.data).slice(0, 200));
      return { ok: false, code: "provider_error", detail: "wallet" };
    }
    return { ok: true, paymobOrderId, redirectUrl };
  } catch (error) {
    console.error("[paymob] network error", order.id, error);
    return { ok: false, code: "network" };
  }
}

/**
 * Verify Paymob's transactional webhook HMAC (SHA-512 over the concatenated
 * fields in Paymob's documented order). Returns true only for a valid hex
 * signature matching PAYMOB_HMAC_SECRET.
 */
export function verifyPaymobHmac(
  obj: Record<string, unknown>,
  receivedHmac: string,
  secret: string
): boolean {
  const order = (obj.order && typeof obj.order === "object"
    ? (obj.order as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const source = (obj.source_data && typeof obj.source_data === "object"
    ? (obj.source_data as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const fields = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    order.id,
    obj.owner,
    obj.pending,
    source.pan,
    source.sub_type,
    source.type,
    obj.success,
  ];
  const concatenated = fields
    .map((v) => {
      if (v === null || v === undefined) return "";
      if (typeof v === "boolean") return v ? "true" : "false";
      return String(v);
    })
    .join("");
  const expected = createHmac("sha512", secret).update(concatenated).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(receivedHmac.trim().toLowerCase(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
