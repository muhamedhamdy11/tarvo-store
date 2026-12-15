import { NextResponse } from "next/server";
import { addReview, listApprovedReviews } from "@/lib/reviews/store";
import { getCatalogProducts } from "@/lib/catalog/store";
import { getOrder } from "@/lib/orders/store";
import { appendNotification } from "@/lib/notifications/store";
import { fireAutomationEvent } from "@/lib/automation/webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 8;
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

export async function GET(request: Request) {
  const productId = new URL(request.url).searchParams.get("productId") ?? "";
  if (!productId) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  const reviews = await listApprovedReviews(productId.slice(0, 40));
  const avg =
    reviews.length > 0
      ? Math.round((reviews.reduce((n, r) => n + r.rating, 0) / reviews.length) * 10) / 10
      : 0;
  return NextResponse.json({ ok: true, reviews, avg, count: reviews.length });
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const clean = (v: unknown, max: number) =>
    typeof v === "string" ? v.trim().slice(0, max) : "";
  const productId = clean(body.productId, 40);
  const name = clean(body.name, 60);
  const text = clean(body.text, 600);
  const rating = Math.round(Number(body.rating) || 0);
  const lang = body.lang === "en" ? "en" : "ar";

  if (!productId || !name || !text || rating < 1 || rating > 5) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const catalog = await getCatalogProducts();
  const product = catalog.find((p) => p.id === productId && !p.hidden);
  if (!product) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  // Verified review: order number + email match a delivered order that
  // contains this product. Verified reviews publish immediately.
  let verified = false;
  const orderId = clean(body.orderId, 40).toUpperCase();
  const email = clean(body.email, 160).toLowerCase();
  if (orderId && email) {
    const order = await getOrder(orderId);
    if (
      order &&
      order.status === "delivered" &&
      order.customer.email.trim().toLowerCase() === email &&
      order.items.some((i) => i.id === productId)
    ) {
      verified = true;
    }
  }

  const review = await addReview({
    productId,
    name,
    rating,
    text,
    lang,
    verified,
    approved: verified,
  });

  if (!verified) {
    await appendNotification({
      type: "review",
      title: {
        en: `New review awaiting approval — ${product.name.en}`,
        ar: `تقييم جديد في انتظار الموافقة — ${product.name.ar}`,
      },
      body: `${name} · ${rating}/5 · ${text.slice(0, 120)}`,
      link: "/admin/reviews",
    });
  }
  fireAutomationEvent("review.created", {
    productId,
    productName: { ar: product.name.ar, en: product.name.en },
    rating,
    verified,
    published: review.approved,
  });

  return NextResponse.json({
    ok: true,
    review,
    published: review.approved,
  });
}
