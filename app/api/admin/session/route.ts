import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  ADMIN_COOKIE,
  adminConfigured,
  adminCookie,
  passwordMatches,
} from "@/lib/orders/auth";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 8;

// In-memory fallback (per serverless instance). The durable throttle lives in
// Supabase table `admin_login_attempts` (see supabase/schema.sql) so failures
// are shared across instances and survive cold starts.
const buckets = new Map<string, { count: number; reset: number }>();

const SUPABASE_URL = process.env.SUPABASE_URL?.trim() || "";
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
const useSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

function memoryLimited(ip: string, now = Date.now()) {
  const bucket = buckets.get(ip);
  return Boolean(bucket && bucket.reset >= now && bucket.count >= LIMIT);
}

function recordMemoryFailure(ip: string) {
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

async function isLimited(ip: string): Promise<boolean> {
  if (memoryLimited(ip)) return true;
  if (!useSupabase) return false;
  try {
    const { data, error } = await db()
      .from("admin_login_attempts")
      .select("count,reset_at")
      .eq("ip", ip)
      .limit(1);
    if (error) return false;
    const row = data?.[0] as { count?: number; reset_at?: string } | undefined;
    if (!row) return false;
    const reset = Date.parse(row.reset_at ?? "");
    if (Number.isFinite(reset) && reset >= Date.now() && (row.count ?? 0) >= LIMIT) {
      buckets.set(ip, { count: LIMIT, reset });
      return true;
    }
  } catch (error) {
    console.error("[admin-session] throttle read failed", error);
  }
  return false;
}

async function recordFailure(ip: string): Promise<void> {
  recordMemoryFailure(ip);
  if (!useSupabase) return;
  try {
    const { error } = await db().rpc("bump_admin_login_attempt", { p_ip: ip });
    if (error) throw error;
  } catch (error) {
    // Table/function not migrated yet or Supabase unreachable: the in-memory
    // limiter above still applies on this instance.
    console.error("[admin-session] throttle write failed", error);
  }
}

async function clearFailures(ip: string): Promise<void> {
  buckets.delete(ip);
  if (!useSupabase) return;
  try {
    await db().from("admin_login_attempts").delete().eq("ip", ip);
  } catch {
    // best-effort cleanup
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

  if (await isLimited(ip)) {
    return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });
  }

  let body: { password?: unknown };
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  if (typeof body.password !== "string" || !passwordMatches(body.password)) {
    await recordFailure(ip);
    return NextResponse.json({ ok: false, code: "wrong" }, { status: 401 });
  }

  const cookie = adminCookie();
  if (!cookie) {
    return NextResponse.json({ ok: false, code: "not_configured" }, { status: 503 });
  }

  await clearFailures(ip);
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
