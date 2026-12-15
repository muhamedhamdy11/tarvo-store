import { NextResponse } from "next/server";
import { appendAudit, getOrder } from "@/lib/orders/store";
import { appendNotification } from "@/lib/notifications/store";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 12;
const buckets = new Map<string, { count: number; reset: number }>();

const REASONS = ["small", "large", "other"] as const;
type Reason = (typeof REASONS)[number];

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

  let body: {
    order?: unknown;
    email?: unknown;
    itemId?: unknown;
    wantedSize?: unknown;
    reason?: unknown;
    note?: unknown;
    kind?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const orderId =
    typeof body.order === "string" ? body.order.trim().toUpperCase() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const itemId = typeof body.itemId === "string" ? body.itemId.trim() : "";
  const wantedSize =
    typeof body.wantedSize === "string" ? body.wantedSize.trim().slice(0, 12) : "";
  const reason = (REASONS as readonly string[]).includes(body.reason as string)
    ? (body.reason as Reason)
    : "";
  const note =
    typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
  const kind = body.kind === "return" ? "return" : "exchange";

  if (
    !/^TRV-[A-Z0-9]{5,12}$/.test(orderId) ||
    !email ||
    !itemId ||
    (kind === "exchange" && !wantedSize) ||
    !reason
  ) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  const order = await getOrder(orderId);
  if (
    !order ||
    order.customer.email.trim().toLowerCase() !== email ||
    !order.items.some((item) => item.id === itemId)
  ) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  await appendAudit({
    event: kind === "return" ? "return_request" : "exchange_request",
    orderId: order.id,
    itemId,
    ...(kind === "exchange" ? { wantedSize } : {}),
    reason,
    note: note || undefined,
    result: "requested",
  });

  await appendNotification({
    type: kind,
    title: {
      en:
        kind === "return"
          ? `New return request ${order.id}`
          : `New exchange request ${order.id} — size ${wantedSize}`,
      ar:
        kind === "return"
          ? `طلب إرجاع جديد ${order.id}`
          : `طلب استبدال جديد ${order.id} — المقاس المطلوب ${wantedSize}`,
    },
    body: `${order.customer.first} ${order.customer.last} · ${itemId}`,
    link: `/admin/orders/${order.id}`,
  });

  return NextResponse.json({ ok: true });
}
