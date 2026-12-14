export type OrderProfit = {
  goodsRevenue: number;
  cogs: number;
  costKnown: boolean;
  missingCost: boolean;
  shippingCharged: number;
  courierCost: number;
  courierCostEstimated: boolean;
  codFee: number;
  netProfit: number;
  marginPct: number;
};

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/**
 * Per-order profit breakdown for the admin dashboard.
 * Net = (subtotal − discount) − COGS − courier cost.
 * Courier cost is the actual amount entered per order (shipment.cost);
 * until it is entered we estimate it with the shipping charged to the
 * customer. The COD fee passes through to the courier and is excluded.
 */
export function computeOrderProfit(
  order: {
    subtotal: number;
    discount: number;
    deliveryFee: number;
    codFee: number;
    items: Array<{ id: string; qty: number }>;
    shipment?: { cost?: number };
  },
  costById: Map<string, number>
): OrderProfit {
  const goodsRevenue = round2(Math.max(0, order.subtotal - order.discount));
  let cogs = 0;
  let costKnown = true;
  for (const item of order.items) {
    const cost = costById.get(item.id) ?? 0;
    if (!costById.has(item.id) || cost <= 0) costKnown = false;
    cogs += cost * item.qty;
  }
  cogs = round2(cogs);
  const courierCostEstimated = order.shipment?.cost === undefined;
  const courierCost = round2(
    order.shipment?.cost ?? order.deliveryFee
  );
  const netProfit = round2(goodsRevenue - cogs - courierCost);
  const marginPct =
    goodsRevenue > 0 ? round2((netProfit / goodsRevenue) * 100) : 0;
  return {
    goodsRevenue,
    cogs,
    costKnown,
    missingCost: !costKnown,
    shippingCharged: round2(order.deliveryFee),
    courierCost,
    courierCostEstimated,
    codFee: round2(order.codFee),
    netProfit,
    marginPct,
  };
}
