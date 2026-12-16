import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendDailyDigest } from "@/lib/orders/digest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Daily digest cron endpoint (Vercel Cron). Requires CRON_SECRET configured
 * and sent as `Authorization: Bearer <CRON_SECRET>` — Vercel adds that header
 * automatically for cron invocations.
 */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const a = Buffer.from(provided);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET?.trim()) {
    return NextResponse.json({ ok: false, code: "not_configured" }, { status: 503 });
  }
  if (!authorized(request)) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  try {
    const result = await sendDailyDigest();
    return NextResponse.json({
      ok: true,
      day: result.day,
      text: result.text,
      email: result.email,
      whatsapp: result.whatsapp,
      digest: result.digest,
    });
  } catch (error) {
    console.error("[digest] cron send failed", error);
    return NextResponse.json({ ok: false, code: "failed" }, { status: 500 });
  }
}
