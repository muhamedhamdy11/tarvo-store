import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { appendNotification } from "@/lib/notifications/store";
import { fireAutomationEvent } from "@/lib/automation/webhook";
import { verifyTurnstile } from "@/lib/security/turnstile";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 6;
const buckets = new Map<string, { count: number; reset: number }>();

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

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status });
}

async function forwardToWebhook(payload: Record<string, unknown>) {
  const url = process.env.NEWSLETTER_WEBHOOK_URL;
  if (!url) return false;

  const raw = JSON.stringify(payload);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "TARVO-Newsletter/1.0",
  };
  const secret = process.env.NEWSLETTER_WEBHOOK_SECRET;
  if (secret) {
    headers["x-tarvo-signature"] =
      "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  }

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: raw,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Webhook responded ${res.status}`);
  }
  return true;
}

async function createResendContact(email: string) {
  const key = process.env.RESEND_API_KEY;
  const audience = process.env.RESEND_AUDIENCE_ID;
  if (!key || !audience) return false;

  const res = await fetch(
    `https://api.resend.com/audiences/${encodeURIComponent(audience)}/contacts`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, unsubscribed: false }),
      signal: AbortSignal.timeout(8000),
    }
  );

  // 409 / 422 mean the contact already exists — that is a success for us.
  if (!res.ok && res.status !== 409 && res.status !== 422) {
    throw new Error(`Resend responded ${res.status}`);
  }
  return true;
}

async function writeDevSink(payload: Record<string, unknown>) {
  if (process.env.NEWSLETTER_DEV_SINK !== "1") return false;
  const dir = path.join(process.cwd(), ".data");
  await mkdir(dir, { recursive: true });
  await appendFile(
    path.join(dir, "newsletter.jsonl"),
    JSON.stringify(payload) + "\n",
    "utf8"
  );
  return true;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (isRateLimited(ip)) {
    return json({ ok: false, code: "rate" }, 429);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, code: "invalid" }, 400);
  }

  // Honeypot: real people never fill this hidden field.
  if (typeof body.company === "string" && body.company.trim()) {
    return json({ ok: true });
  }

  if (!(await verifyTurnstile(body.turnstileToken))) {
    return json({ ok: false, code: "turnstile" }, 403);
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return json({ ok: false, code: "email" }, 400);
  }

  const lang = body.lang === "en" ? "en" : "ar";
  const source =
    typeof body.source === "string" ? body.source.slice(0, 60) : "site";
  const payload = {
    brand: "TARVO",
    email,
    lang,
    source,
    at: new Date().toISOString(),
  };

  try {
    const delivered =
      (await forwardToWebhook(payload)) ||
      (await createResendContact(email)) ||
      (await writeDevSink(payload));
    if (delivered) {
      await appendNotification({
        type: "newsletter",
        title: {
          en: `New newsletter signup: ${email}`,
          ar: `اشتراك جديد في النشرة: ${email}`,
        },
        link: "/admin/orders",
      });
      fireAutomationEvent("newsletter.subscribed", payload);
      return json({ ok: true });
    }
  } catch (error) {
    console.error("[newsletter] delivery failed", error);
    return json({ ok: false, code: "failed" }, 502);
  }

  return json({ ok: false, code: "not_configured" }, 503);
}
