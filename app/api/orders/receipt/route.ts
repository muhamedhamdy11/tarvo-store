import { NextResponse } from "next/server";
import { appendAudit, getOrder, updateOrder } from "@/lib/orders/store";
import { appendNotification } from "@/lib/notifications/store";

export const runtime = "nodejs";

/**
 * Manual-wallet transfer screenshot.
 *
 * The customer uploads the screenshot from the success page right after the
 * order is saved (order id + the email used at checkout prove ownership).
 * The image is compressed in the browser, re-validated here (magic bytes,
 * size, content type) and stored on the order as a data URL so it lives in the
 * same protected store as the order itself. The owner reviews it from the
 * dashboard before confirming the transfer as paid.
 */

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 6;
const MAX_BYTES = 1_200_000;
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

function sniff(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (rateLimited(ip)) {
    return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });
  }

  let body: { order?: unknown; email?: unknown; image?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const orderId =
    typeof body.order === "string" ? body.order.trim().toUpperCase() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const image = typeof body.image === "string" ? body.image.trim() : "";

  if (!/^TRV-[A-Z0-9]{5,12}$/.test(orderId) || !email || !image) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const match = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(image);
  if (!match) {
    return NextResponse.json({ ok: false, code: "type" }, { status: 415 });
  }
  const buffer = Buffer.from(match[1], "base64");
  const mime = sniff(buffer);
  if (!mime || buffer.length > MAX_BYTES || buffer.length < 1000) {
    return NextResponse.json({ ok: false, code: "type" }, { status: 415 });
  }

  const order = await getOrder(orderId);
  if (
    !order ||
    order.customer.email.trim().toLowerCase() !== email ||
    order.mode !== "manual" ||
    order.payment !== "wallet" ||
    order.paymentStatus !== "pending"
  ) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  const firstUpload = !order.paymentProof;
  const uploadedAt = new Date().toISOString();
  const saved = await updateOrder(order.id, {
    paymentProof: {
      image: `data:${mime};base64,${buffer.toString("base64")}`,
      uploadedAt,
    },
  });
  if (!saved) {
    return NextResponse.json({ ok: false, code: "save" }, { status: 503 });
  }

  await appendAudit({
    event: "wallet_receipt_uploaded",
    orderId: order.id,
    bytes: buffer.length,
    mime,
    replaced: !firstUpload,
  });

  if (firstUpload) {
    await appendNotification({
      type: "wallet",
      title: {
        en: `Wallet transfer screenshot for ${order.id}`,
        ar: `صورة تحويل المحفظة للطلب ${order.id}`,
      },
      body: `${order.customer.first} ${order.customer.last} · ${order.total} EGP`,
      link: `/admin/orders/${order.id}`,
    });
  }

  return NextResponse.json({ ok: true });
}
