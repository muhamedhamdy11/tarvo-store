import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  adminConfigured,
  adminCookie,
  passwordMatches,
} from "@/lib/orders/auth";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 8;
const buckets = new Map<string, { count: number; reset: number }>();

function isLimited(ip: string) {
  const bucket = buckets.get(ip);
  return Boolean(bucket && bucket.reset >= Date.now() && bucket.count >= LIMIT);
}

function recordFailure(ip: string) {
  const now = Date.now();
  if (buckets.size > 1000) {
    for (const [key, bucket] of buckets) {
      if (bucket.reset < now) buckets.delete(key);
    }
  }
  const bucket = buckets.get(ip);
  if (!bucket || bucket.reset < now) {
    buckets.set(ip, { count: 1, reset: now + WINDOW_MS });
  } else {
    bucket.count += 1;
  }
}

export async function POST(request: Request) {
  if (!adminConfigured()) {
    return NextResponse.json(
      { ok: false, code: "not_configured" },
      { status: 503 }
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (isLimited(ip)) {
    return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });
  }

  let body: { password?: unknown };
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  if (typeof body.password !== "string" || !passwordMatches(body.password)) {
    recordFailure(ip);
    return NextResponse.json({ ok: false, code: "wrong" }, { status: 401 });
  }

  const cookie = adminCookie();
  if (!cookie) {
    return NextResponse.json({ ok: false, code: "not_configured" }, { status: 503 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(cookie);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}
