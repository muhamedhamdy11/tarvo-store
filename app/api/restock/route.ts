import { NextResponse } from "next/server";
import { getCatalogProducts } from "@/lib/catalog/store";
import { appendNotification } from "@/lib/notifications/store";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 6;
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;

/** "Notify me" for a sold-out size — lands in the admin bell + owner alerts. */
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
  const size = clean(body.size, 20);
  const contact = clean(body.contact, 160);
  const lang = body.lang === "en" ? "en" : "ar";

  const contactOk =
    EMAIL_RE.test(contact) || PHONE_RE.test(contact.replace(/[\s-]/g, ""));
  if (!productId || !size || !contactOk) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const catalog = await getCatalogProducts();
  const product = catalog.find((p) => p.id === productId && !p.hidden);
  if (!product || !product.sizes.includes(size)) {
    return NextResponse.json({ ok: false, code: "not_found" }, { status: 404 });
  }

  await appendNotification({
    type: "restock",
    title: {
      en: `Restock alert: ${product.name.en} — size ${size}`,
      ar: `تنبيه رجوع مقاس: ${product.name.ar} — مقاس ${size}`,
    },
    body: `${contact} (${lang === "ar" ? "عميل مهتم" : "interested customer"})`,
    link: "/admin/catalog",
  });

  return NextResponse.json({ ok: true });
}
