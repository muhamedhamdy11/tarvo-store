import { NextResponse } from "next/server";
import { getOrder, toPublicOrder } from "@/lib/orders/store";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 12;
const buckets = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string) {
  const now = Date.now();
  if (buckets.size > 4000) buckets.clear();
  const bucket = buckets.get(ip);
  if (!bucket || bucket.reset < now) {
    buckets.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > LIMIT;
}

/** Forgiving order-number cleanup: Arabic numerals, spaces, missing prefix. */
function normalizeOrderId(raw: string): string {
  const western = raw
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/\s+/g, "")
    .trim()
    .toUpperCase();
  if (/^[A-Z0-9]{5,12}$/.test(western) && !western.startsWith("TRV-")) {
    return `TRV-${western}`;
  }
  return western;
}

/** Egyptian mobile normalization: +20 / 20 / 0 prefixes all become 01… */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("20")) return `0${digits.slice(2)}`;
  if (digits.length === 13 && digits.startsWith("0020")) return `0${digits.slice(4)}`;
  return digits;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (rateLimited(ip)) {
    return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });
  }

  let body: { order?: unknown; email?: unknown; phone?: unknown };
  try {
    body = (await request.json()) as { order?: unknown; email?: unknown; phone?: unknown };
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const orderId =
    typeof body.order === "string" ? normalizeOrderId(body.order) : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone =
    typeof body.phone === "string" ? normalizePhone(body.phone) : "";

  if (!/^TRV-[A-Z0-9]{5,12}$/.test(orderId) || (!email && phone.length < 10)) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  const order = await getOrder(orderId);
  if (!order) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  const emailOk =
    email.length > 0 &&
    order.customer.email.trim().toLowerCase() === email;
  const phoneOk =
    phone.length >= 10 &&
    normalizePhone(order.customer.phone) === phone;

  if (!emailOk && !phoneOk) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, order: toPublicOrder(order) });
}
