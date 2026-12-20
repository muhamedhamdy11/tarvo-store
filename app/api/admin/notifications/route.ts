import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import {
  clearNotifications,
  listNotifications,
  markNotificationsRead,
} from "@/lib/notifications/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const items = await listNotifications(50);
  const unread = items.filter((i) => !i.read).length;
  return NextResponse.json({ ok: true, items, unread });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  let body: { id?: unknown };
  try {
    body = (await request.json()) as { id?: unknown };
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  try {
    await markNotificationsRead(typeof body.id === "string" ? body.id : undefined);
    const items = await listNotifications(50);
    return NextResponse.json({ ok: true, items, unread: items.filter((i) => !i.read).length });
  } catch {
    return NextResponse.json({ ok: false, code: "failed" }, { status: 500 });
  }
}

/** Delete notifications. `?type=csp` clears one type; no type clears all. */
export async function DELETE(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const url = new URL(request.url);
  const type = url.searchParams.get("type")?.trim() || undefined;
  try {
    const removed = await clearNotifications(type);
    const items = await listNotifications(50);
    return NextResponse.json({
      ok: true,
      removed,
      items,
      unread: items.filter((i) => !i.read).length,
    });
  } catch {
    return NextResponse.json({ ok: false, code: "failed" }, { status: 500 });
  }
}
