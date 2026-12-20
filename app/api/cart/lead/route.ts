import { NextResponse } from "next/server";
import { isValidEgyptPhone, normalizeEmail, normalizePhone } from "@/lib/orders/phone";
import { appendNotification } from "@/lib/notifications/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Abandoned-cart lead capture. When a shopper enters a valid phone + email
 * at checkout but doesn't place the order, the owner gets a bell
 * notification (and the configured WhatsApp/Telegram/ntfy alert) with the
 * bag contents so they can follow up personally. Contact details go to the
 * owner-only notifications feed — never logged anywhere else.
 */
export async function POST(request: Request) {
  let body: { phone?: unknown; email?: unknown; items?: unknown; total?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const phoneRaw = typeof body.phone === "string" ? body.phone : "";
  const email = normalizeEmail(typeof body.email === "string" ? body.email : "");
  if (
    !isValidEgyptPhone(phoneRaw) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
  ) {
    return NextResponse.json({ ok: false, code: "invalid_contact" }, { status: 400 });
  }

  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 12) : [];
  const items = rawItems
    .map((it) => {
      const o = (it && typeof it === "object" ? it : {}) as Record<string, unknown>;
      const nameAr = typeof o.nameAr === "string" ? o.nameAr.trim().slice(0, 60) : "";
      const nameEn = typeof o.nameEn === "string" ? o.nameEn.trim().slice(0, 60) : "";
      const qty = Math.max(1, Math.min(99, Math.floor(Number(o.qty) || 1)));
      return { nameAr, nameEn, qty };
    })
    .filter((i) => i.nameAr || i.nameEn);
  if (!items.length) {
    return NextResponse.json({ ok: false, code: "empty_cart" }, { status: 400 });
  }

  const totalRaw = Number(body.total);
  const total = Number.isFinite(totalRaw) && totalRaw > 0 ? Math.round(totalRaw) : 0;
  const summary = items
    .map((i) => `${i.nameAr || i.nameEn} ×${i.qty}`)
    .join("، ");
  const bodyText = [
    `الموبايل: ${normalizePhone(phoneRaw)} · الإيميل: ${email}`,
    `السلة: ${summary}`,
    total ? `الإجمالي التقريبي: ${total} ج.م` : "",
  ]
    .filter(Boolean)
    .join("\n");

  await appendNotification({
    type: "cart_lead",
    title: { ar: "سلة لم تُكمل — عميل محتمل", en: "Abandoned cart lead" },
    body: bodyText,
    link: "/admin/orders",
  });

  return NextResponse.json({ ok: true });
}
