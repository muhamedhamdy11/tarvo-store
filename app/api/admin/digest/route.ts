import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { getCatalogState } from "@/lib/catalog/store";
import { listOrders } from "@/lib/orders/store";
import { computeDigest, digestText, sendDailyDigest } from "@/lib/orders/digest";
import { emailConfigured } from "@/lib/orders/email";
import { whatsappConfigured } from "@/lib/notifications/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Preview the daily digest without sending anything. */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const [catalog, orders] = await Promise.all([
    getCatalogState(),
    listOrders(2000),
  ]);
  const digest = computeDigest(orders, catalog.products);
  const emailTo = catalog.settings.digestEmail || process.env.ORDER_NOTIFY_EMAIL || "";
  return NextResponse.json({
    ok: true,
    text: digestText(digest),
    digest,
    emailTo,
    emailConfigured: emailConfigured() && Boolean(emailTo),
    whatsappConfigured: whatsappConfigured(),
    cronConfigured: Boolean(process.env.CRON_SECRET?.trim()),
  });
}

/** Send the digest right now (manual button in the dashboard). */
export async function POST() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  try {
    const result = await sendDailyDigest();
    return NextResponse.json(result);
  } catch (error) {
    console.error("[digest] manual send failed", error);
    return NextResponse.json({ ok: false, code: "failed" }, { status: 500 });
  }
}
