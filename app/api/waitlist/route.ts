import { NextResponse } from "next/server";
import { isValidEgyptPhone, normalizeEmail, normalizePhone } from "@/lib/orders/phone";
import { appendNotification } from "@/lib/notifications/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Drop 002 / restock waitlist capture. Accepts an email or an Egyptian
 * mobile number and drops it into the owner-only notifications bell (same
 * trust domain as orders) so the owner can announce the next drop.
 */
export async function POST(request: Request) {
  let body: { contact?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const raw = typeof body.contact === "string" ? body.contact.trim().slice(0, 120) : "";
  const email = normalizeEmail(raw);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const phoneOk = !emailOk && isValidEgyptPhone(raw);
  if (!emailOk && !phoneOk) {
    return NextResponse.json({ ok: false, code: "invalid_contact" }, { status: 400 });
  }

  const display = emailOk ? email : normalizePhone(raw);
  await appendNotification({
    type: "waitlist",
    title: { ar: "قائمة انتظار Drop 002", en: "Drop 002 waitlist" },
    body: `بيانات التواصل: ${display}`,
    link: "/admin",
  });

  return NextResponse.json({ ok: true });
}
