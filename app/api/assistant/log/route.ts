import { NextResponse } from "next/server";
import { appendTaviEntry } from "@/lib/assistant/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 60;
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

/**
 * Fire-and-forget TAVI conversation logging (widget → studio dashboard).
 * Public by design (the widget runs for anonymous visitors) but strictly
 * sanitized and rate-limited; the order-tracking identifier turn is never
 * sent by the widget (see AssistantWidget).
 */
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

  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim().slice(0, 64) : "";
  const user = typeof body.user === "string" ? body.user.trim().slice(0, 600) : "";
  const assistant = typeof body.assistant === "string" ? body.assistant.trim().slice(0, 600) : "";
  if (!sessionId || (!user && !assistant)) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  await appendTaviEntry({
    sessionId,
    lang: body.lang === "en" ? "en" : "ar",
    path: typeof body.path === "string" ? body.path.slice(0, 120) : "",
    user,
    assistant,
  });

  return NextResponse.json({ ok: true });
}
