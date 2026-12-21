import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { appendAudit, deleteOrder, listOrders } from "@/lib/orders/store";
import { removeNotificationsByLinks } from "@/lib/notifications/store";
import { mutateCatalogState } from "@/lib/catalog/store";
import { adjustProductStock } from "@/lib/data";
import { releasesStock } from "@/lib/orders/stock";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Owner-requested cleanup:
 * - Default: permanently delete DEMO orders only (mode === "demo" — fake
 *   card/wallet test orders). Real COD orders are never touched.
 * - Body { all: true, confirm: "PURGE-ALL-ORDERS" }: delete EVERY order.
 *   Only for wiping a store that has no real orders yet (pre-launch tests);
 *   the explicit confirmation keeps it out of reach of an accidental call.
 * Tracked stock reserved by deleted orders created after auto-stock shipped
 * (2026-12-15 15:08 Cairo) is restored first; older orders predate stock
 * deduction, so nothing is restored. Notifications pointing at deleted
 * orders are removed too.
 */
const AUTO_STOCK_SINCE = "2026-12-15T13:08:26.000Z";

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  let all = false;
  try {
    const body = (await request.json()) as { all?: unknown; confirm?: unknown };
    all = body?.all === true && body?.confirm === "PURGE-ALL-ORDERS";
  } catch {
    /* no body: demo-only cleanup */
  }

  const orders = await listOrders(5000);
  const targets = all ? orders : orders.filter((o) => o.mode === "demo");
  if (targets.length === 0) {
    return NextResponse.json({ ok: true, deleted: 0, notificationsRemoved: 0, all });
  }

  // Restore reserved stock for orders that actually deducted it.
  const restoreItems = targets
    .filter(
      (o) => !releasesStock(o.status) && o.createdAt >= AUTO_STOCK_SINCE
    )
    .flatMap((o) =>
      o.items.map((i) => ({
        id: i.id,
        size: i.size,
        colorEn: i.color.en,
        colorHex: i.hex,
        qty: i.qty,
      }))
    );
  if (restoreItems.length > 0) {
    await mutateCatalogState((state) => {
      const adj = adjustProductStock(state.products, restoreItems, 1);
      return {
        next: adj.changed ? { ...state, products: adj.products } : null,
        result: null,
      };
    }).catch((error) => console.error("[purge-demo] stock restore failed", error));
  }

  const ids: string[] = [];
  for (const order of targets) {
    if (await deleteOrder(order.id).catch(() => false)) ids.push(order.id);
  }

  const notificationsRemoved = await removeNotificationsByLinks(
    ids.map((id) => `/admin/orders/${id}`)
  ).catch(() => 0);

  await appendAudit({
    action: all ? "purge_all_orders" : "purge_demo_orders",
    count: ids.length,
    ids,
    notificationsRemoved,
  }).catch(() => undefined);

  return NextResponse.json({
    ok: true,
    deleted: ids.length,
    notificationsRemoved,
    all,
  });
}
