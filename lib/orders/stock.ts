import { getCatalogState, saveCatalogState } from "@/lib/catalog/store";
import { adjustProductStock } from "@/lib/data";
import type { Order, OrderStatus } from "./types";

/** Statuses where the reserved stock is back in the catalog. */
export function releasesStock(status: string): boolean {
  return status === "cancelled" || status === "returned";
}

/**
 * Keep stock symmetric across every status transition:
 * entering cancelled/returned restores the reserved quantities (+),
 * leaving those statuses reserves them again (−). Any other transition
 * does not touch stock.
 */
export async function syncStockForStatus(
  order: Order,
  from: OrderStatus,
  to: OrderStatus
): Promise<void> {
  if (from === to || releasesStock(from) === releasesStock(to)) return;
  const direction = releasesStock(to) ? 1 : -1;
  const state = await getCatalogState();
  const adj = adjustProductStock(
    state.products,
    order.items.map((i) => ({
      id: i.id,
      size: i.size,
      colorEn: i.color.en,
      colorHex: i.hex,
      qty: i.qty,
    })),
    direction as 1 | -1
  );
  if (adj.changed) {
    await saveCatalogState({ products: adj.products }).catch((error) =>
      console.error("[orders] stock sync failed", order.id, error)
    );
  }
}
