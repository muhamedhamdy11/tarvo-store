import { NextResponse } from "next/server";
import { appendAudit } from "@/lib/orders/store";
import { appendNotification } from "@/lib/notifications/store";

export const runtime = "nodejs";

/**
 * CSP violation report sink. The site ships Content-Security-Policy in
 * report-only mode; browsers POST violations here. Reports are deduped by
 * signature for 10 minutes, rate-limited per IP, and only a sanitised
 * summary (directive + blocked host/path, no page content or query
 * strings) is persisted to the audit log + studio notifications.
 */

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 60;
const buckets = new Map<string, { count: number; reset: number }>();
const seen = new Map<string, { count: number; reset: number }>();

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim();
  return ip || request.headers.get("x-real-ip") || "local";
}

function rateLimited(ip: string) {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [key, bucket] of buckets) {
      if (bucket.reset < now) buckets.delete(key);
    }
  }
  const bucket = buckets.get(ip);
  if (!bucket || bucket.reset < now) {
    buckets.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > LIMIT;
}

function pathOnly(uri: string): string {
  try {
    const u = new URL(uri);
    return `${u.origin}${u.pathname}`.slice(0, 300);
  } catch {
    return uri.slice(0, 200);
  }
}

type CspReport = {
  directive: string;
  blockedUri: string;
  documentUri: string;
  disposition: string;
};

function extractReports(body: unknown): CspReport[] {
  const items: unknown[] = Array.isArray(body) ? body : [body];
  const out: CspReport[] = [];
  for (const item of items) {
    const o = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const raw =
      o["csp-report"] && typeof o["csp-report"] === "object"
        ? (o["csp-report"] as Record<string, unknown>)
        : o.body && typeof o.body === "object"
          ? (o.body as Record<string, unknown>)
          : o;
    const directive = String(
      raw["effective-directive"] || raw["violated-directive"] || ""
    ).slice(0, 80);
    const blocked = String(raw["blocked-uri"] || raw["blockedURL"] || "").slice(0, 400);
    const doc = String(raw["document-uri"] || raw["documentURL"] || "").slice(0, 400);
    if (!directive && !blocked) continue;
    out.push({
      directive: directive || "unknown",
      blockedUri: blocked || "unknown",
      documentUri: doc,
      disposition: String(raw["disposition"] || "").slice(0, 20),
    });
  }
  return out;
}

export async function POST(request: Request) {
  if (rateLimited(clientIp(request))) {
    return NextResponse.json({ ok: false, code: "rate" }, { status: 429 });
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  if (text.length > 16384) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = JSON.parse(text) as unknown;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const reports = extractReports(body).slice(0, 10);
  if (!reports.length) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const now = Date.now();
  if (seen.size > 5000) {
    for (const [key, entry] of seen) {
      if (entry.reset < now) seen.delete(key);
    }
  }

  for (const report of reports) {
    const blockedSafe = /^(inline|eval|data:|blob:)/.test(report.blockedUri)
      ? report.blockedUri.slice(0, 40)
      : pathOnly(report.blockedUri);
    const docSafe = report.documentUri ? pathOnly(report.documentUri) : "";
    const signature = `${report.directive}|${blockedSafe}|${docSafe}`;
    const prev = seen.get(signature);
    if (prev && prev.reset >= now) {
      prev.count += 1;
      continue;
    }
    seen.set(signature, { count: 1, reset: now + WINDOW_MS });
    await appendAudit({
      type: "csp-report",
      directive: report.directive,
      blockedUri: blockedSafe,
      documentUri: docSafe,
      disposition: report.disposition,
    });
    await appendNotification({
      type: "csp",
      title: {
        en: `CSP report: ${report.directive}`,
        ar: `تقرير حماية محتوى: ${report.directive}`,
      },
      body: blockedSafe,
      link: "/admin",
    }).catch(() => undefined);
  }

  return new NextResponse(null, { status: 204 });
}
