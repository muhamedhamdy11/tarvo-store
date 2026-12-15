import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { sendAutomationTest } from "@/lib/automation/webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Dashboard "send test event" for the outgoing automation webhook. */
export async function POST() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const result = await sendAutomationTest();
  if (!result.configured) {
    return NextResponse.json({ ok: false, code: "not_configured" }, { status: 400 });
  }
  return NextResponse.json({ ok: result.ok }, { status: result.ok ? 200 : 502 });
}
