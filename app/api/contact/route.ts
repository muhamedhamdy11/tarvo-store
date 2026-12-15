import { NextResponse } from "next/server";
import { appendNotification } from "@/lib/notifications/store";
import { verifyTurnstile } from "@/lib/security/turnstile";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 6;
const buckets = new Map<string, { count: number; reset: number }>();
const PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;

function isRateLimited(ip: string) {
  const now = Date.now();
  if (buckets.size > 5000) buckets.clear();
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

  if (isRateLimited(ip)) {
    return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  // Honeypot: real people never fill this hidden field.
  if (typeof body.company === "string" && body.company.trim()) {
    return NextResponse.json({ ok: true });
  }

  if (!(await verifyTurnstile(body.turnstileToken))) {
    return NextResponse.json({ ok: false, code: "turnstile" }, { status: 403 });
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const phone = typeof body.phone === "string" ? body.phone.trim().replace(/[\s-]/g, "") : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 1000) : "";

  if (!name || !message || !PHONE_RE.test(phone)) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  await appendNotification({
    type: "complaint",
    title: {
      en: `New message from ${name}`,
      ar: `رسالة جديدة من ${name}`,
    },
    body: `${phone} — ${message.slice(0, 200)}`,
    link: "/admin/orders",
  });

  return NextResponse.json({ ok: true });
}
