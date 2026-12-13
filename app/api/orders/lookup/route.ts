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

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (rateLimited(ip)) {
    return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });
  }

  let body: { order?: unknown; email?: unknown };
  try {
    body = (await request.json()) as { order?: unknown; email?: unknown };
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const orderId =
    typeof body.order === "string" ? body.order.trim().toUpperCase() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!/^TRV-[A-Z0-9]{5,12}$/.test(orderId) || !email) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  const order = await getOrder(orderId);
  if (!order || order.customer.email.trim().toLowerCase() !== email) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, order: toPublicOrder(order) });
}
