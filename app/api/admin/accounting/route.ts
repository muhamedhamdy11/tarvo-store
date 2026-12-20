import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import {
  applyRecurring,
  getAccountingState,
  saveAccountingState,
  purchaseTotal,
  type AccountingState,
} from "@/lib/accounting/store";
import { listOrders } from "@/lib/orders/store";
import { listNotifications } from "@/lib/notifications/store";
import { getCatalogProducts, mutateCatalogState } from "@/lib/catalog/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

async function buildReport(state: AccountingState, month: string | null) {
  const [orders, catalog] = await Promise.all([
    listOrders(1000),
    getCatalogProducts(),
  ]);

  const costById = new Map(catalog.map((p) => [p.id, p.costPrice ?? 0]));
  const nameById = new Map(catalog.map((p) => [p.id, p.name]));

  // Customers derived from orders (latest name/phone/governorate wins).
  const custMap = new Map<string, {
    name: string; phone: string; email: string; governorate: string;
    ordersCount: number; totalSpent: number; lastOrderAt: string;
  }>();
  // Cancelled and returned orders never count as live sales or profit.
  const live = orders.filter((o) => o.status !== "cancelled" && o.status !== "returned");
  for (const o of [...live].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const key = o.customer.email.trim().toLowerCase();
    const cur = custMap.get(key) ?? {
      name: "", phone: "", email: o.customer.email, governorate: "",
      ordersCount: 0, totalSpent: 0, lastOrderAt: "",
    };
    cur.name = `${o.customer.first} ${o.customer.last}`.trim();
    cur.phone = o.customer.phone;
    cur.governorate = o.customer.governorate;
    cur.ordersCount += 1;
    cur.totalSpent = round2(cur.totalSpent + o.total);
    cur.lastOrderAt = o.createdAt;
    custMap.set(key, cur);
  }
  const customers = [...custMap.values()].sort((a, b) =>
    b.lastOrderAt.localeCompare(a.lastOrderAt)
  );

  // Profit (demo orders excluded; COD fee is a pass-through, excluded).
  const real = live.filter(
    (o) => o.mode !== "demo" && (!month || o.createdAt.startsWith(month))
  );
  let revenue = 0;
  let cogs = 0;
  let shippingCharged = 0;
  let shippingCostTotal = 0;
  let codFeesTotal = 0;
  const missingCostIds = new Set<string>();
  const perProductMap = new Map<string, {
    id: string; name: { en: string; ar: string }; qty: number;
    revenue: number; cogs: number; costKnown: boolean;
  }>();
  for (const o of real) {
    revenue += Math.max(0, o.subtotal - o.discount);
    shippingCharged += o.deliveryFee;
    shippingCostTotal += o.shipment?.cost ?? o.deliveryFee;
    codFeesTotal += o.codFee;
    for (const item of o.items) {
      const costKnown = (costById.get(item.id) ?? 0) > 0 || catalog.some((p) => p.id === item.id && (p.costPrice ?? 0) > 0);
      if (!catalog.some((p) => p.id === item.id) || !costKnown) missingCostIds.add(item.id);
      const c = costById.get(item.id) ?? 0;
      cogs += c * item.qty;
      const cur = perProductMap.get(item.id) ?? {
        id: item.id,
        name: nameById.get(item.id) ?? item.name,
        qty: 0, revenue: 0, cogs: 0, costKnown,
      };
      cur.qty += item.qty;
      cur.revenue = round2(cur.revenue + item.price * item.qty);
      cur.cogs = round2(cur.cogs + c * item.qty);
      cur.costKnown = costKnown;
      perProductMap.set(item.id, cur);
    }
  }
  cogs = round2(cogs);
  revenue = round2(revenue);
  shippingCharged = round2(shippingCharged);
  shippingCostTotal = round2(shippingCostTotal);
  codFeesTotal = round2(codFeesTotal);
  const estProfit = round2(revenue - cogs - shippingCostTotal);
  const marginPct = revenue > 0 ? round2((estProfit / revenue) * 100) : 0;
  const perProduct = [...perProductMap.values()]
    .map((p) => ({ ...p, profit: round2(p.revenue - p.cogs) }))
    .sort((a, b) => b.profit - a.profit);

  // Sales by colour (real orders only, same month window as profit above).
  const byColorMap = new Map<string, { color: { en: string; ar: string }; qty: number; revenue: number }>();
  for (const o of real) {
    for (const item of o.items) {
      const en = item.color?.en ?? "";
      const ar = item.color?.ar ?? en;
      const key = en || ar || "—";
      const cur = byColorMap.get(key) ?? { color: { en, ar }, qty: 0, revenue: 0 };
      cur.qty += item.qty;
      cur.revenue = round2(cur.revenue + item.price * item.qty);
      byColorMap.set(key, cur);
    }
  }
  const salesByColor = [...byColorMap.values()].sort((a, b) => b.qty - a.qty);

  // Supplier payables + treasury balances.
  const payables = state.suppliers.map((s) => {
    const bought = state.purchases
      .filter((p) => p.supplierId === s.id)
      .reduce((n, p) => n + purchaseTotal(p), 0);
    const paid = state.purchases
      .filter((p) => p.supplierId === s.id)
      .reduce((n, p) => n + p.paidAmount, 0);
    return {
      supplierId: s.id,
      name: s.name,
      payable: round2(s.openingBalance + bought - paid),
    };
  });
  const balances = state.accounts.map((a) => {
    let bal = a.openingBalance;
    for (const e of state.entries) {
      if (e.accountId !== a.id) continue;
      bal += e.direction === "in" ? e.amount : -e.amount;
    }
    return { accountId: a.id, name: a.name, balance: round2(bal) };
  });

  // Monthly operations snapshot (complaints/exchanges come from the
  // notifications feed, which keeps the latest 200 items).
  const inMonth = (iso?: string) =>
    !month || (iso ? iso.startsWith(month) : false);
  let notifs: Array<{ type: string; createdAt: string }> = [];
  try {
    notifs = await listNotifications(200);
  } catch {
    notifs = [];
  }
  const monthOrders = orders.filter((o) => inMonth(o.createdAt));
  const cancelledInMonth = monthOrders.filter(
    (o) => o.status === "cancelled" || o.status === "returned"
  );
  const collectionsInMonth = orders.filter(
    (o) => Boolean(o.collectedAt) && inMonth(o.collectedAt)
  );
  const monthly = {
    ordersTotal: monthOrders.length,
    cancelledCount: cancelledInMonth.length,
    cancelledValue: round2(cancelledInMonth.reduce((n, o) => n + o.total, 0)),
    deliveredCount: monthOrders.filter((o) => o.status === "delivered").length,
    demoCount: monthOrders.filter((o) => o.mode === "demo").length,
    complaints: notifs.filter((n) => n.type === "complaint" && inMonth(n.createdAt)).length,
    exchanges: notifs.filter((n) => n.type === "exchange" && inMonth(n.createdAt)).length,
    returns: notifs.filter((n) => n.type === "return" && inMonth(n.createdAt)).length,
    collectionsCount: collectionsInMonth.length,
    collectionsTotal: round2(
      collectionsInMonth.reduce((n, o) => n + (o.collectedAmount ?? o.total), 0)
    ),
    treasuryOut: round2(
      state.entries
        .filter((e) => e.direction === "out" && inMonth(e.date))
        .reduce((n, e) => n + e.amount, 0)
    ),
    purchasesTotal: round2(
      state.purchases
        .filter((p) => inMonth(p.date))
        .reduce((n, p) => n + purchaseTotal(p), 0)
    ),
    codFees: codFeesTotal,
  };

  return {
    catalogProducts: catalog.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      costPrice: p.costPrice ?? 0,
    })),
    customers,
    profit: {
      revenue, cogs, shippingCharged, shippingCost: shippingCostTotal,
      codFees: codFeesTotal, estProfit, marginPct,
      ordersCount: real.length,
      excludedDemoCount: live.length - real.length,
      missingCost: [...missingCostIds].map((id) => ({
        id,
        name: nameById.get(id) ?? { en: id, ar: id },
      })),
    },
    perProduct,
    salesByColor,
    monthly,
    payables,
    balances,
  };
}

export async function GET(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const monthParam = new URL(request.url).searchParams.get("month");
  const month = monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : null;

  const initial = await getAccountingState();
  const { state: generated, changed } = applyRecurring(initial);
  let state = generated;
  if (changed) {
    try {
      state = await saveAccountingState(generated);
    } catch (error) {
      console.error("[accounting] recurring generation save failed", error);
    }
  }
  const report = await buildReport(state, month);
  return NextResponse.json({ ok: true, state, ...report });
}

export async function PUT(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  let body: AccountingState;
  try {
    body = (await request.json()) as AccountingState;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  try {
    const saved = await saveAccountingState(body);

    // Weighted-average cost: refresh catalog costPrice for products linked
    // in purchase lines (simple average weighted by purchased quantities).
    try {
      const weighted = new Map<string, { qty: number; cost: number }>();
      for (const pur of saved.purchases) {
        for (const line of pur.lines) {
          if (!line.productId) continue;
          const cur = weighted.get(line.productId) ?? { qty: 0, cost: 0 };
          cur.qty += line.qty;
          cur.cost += line.qty * line.unitCost;
          weighted.set(line.productId, cur);
        }
      }
      if (weighted.size > 0) {
        // Atomic: only costPrice is touched, on the fresh product list.
        await mutateCatalogState((state) => {
          let costChanged = false;
          const updated = state.products.map((p) => {
            const w = weighted.get(p.id);
            if (!w || w.qty <= 0) return p;
            const avg = Math.round((w.cost / w.qty) * 100) / 100;
            if (avg > 0 && avg !== (p.costPrice ?? 0)) {
              costChanged = true;
              return { ...p, costPrice: avg };
            }
            return p;
          });
          return {
            next: costChanged ? { ...state, products: updated } : null,
            result: null,
          };
        });
      }
    } catch (error) {
      console.error("[accounting] weighted cost update failed", error);
    }

    return NextResponse.json({ ok: true, state: saved });
  } catch (error) {
    console.error("[accounting] save failed", error);
    return NextResponse.json({ ok: false, code: "save_failed" }, { status: 500 });
  }
}
