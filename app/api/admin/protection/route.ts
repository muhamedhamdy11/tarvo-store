import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { getCatalogState, saveCatalogState } from "@/lib/catalog/store";
import { listOrders } from "@/lib/orders/store";
import {
  resolveProtection,
  returnStats,
} from "@/lib/orders/protection";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Load the protection rules + digest email + live risk stats. */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const [catalog, orders] = await Promise.all([
    getCatalogState(),
    listOrders(2000),
  ]);
  const active = orders.filter(
    (o) => o.status !== "cancelled" && o.status !== "returned" && o.status !== "delivered"
  );
  const flagged = active.filter((o) => o.risk);
  return NextResponse.json({
    ok: true,
    protection: resolveProtection(catalog.settings),
    digestEmail: catalog.settings.digestEmail ?? "",
    stats: {
      flaggedCount: flagged.length,
      highRiskCount: flagged.filter((o) => o.risk?.level === "high").length,
      returns: returnStats(orders),
    },
  });
}

/** Save protection rules + digest email into the shared store settings. */
export async function PUT(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  let body: { protection?: unknown; digestEmail?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const state = await getCatalogState();
  const saved = await saveCatalogState({
    products: state.products,
    categories: state.categories,
    promos: state.promos,
    settings: {
      ...state.settings,
      ...(body.protection !== undefined ? { protection: body.protection } : {}),
      ...(body.digestEmail !== undefined ? { digestEmail: body.digestEmail } : {}),
    },
  });

  return NextResponse.json({
    ok: true,
    protection: resolveProtection(saved.settings),
    digestEmail: saved.settings.digestEmail ?? "",
  });
}
