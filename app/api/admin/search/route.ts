import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { listOrders } from "@/lib/orders/store";
import { getCatalogProducts } from "@/lib/catalog/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dashboard global search: order id / customer phone / name, and products
 * by name/id/slug. Admin-only; results are capped and minimal.
 */
export async function GET(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ ok: true, orders: [], products: [] });
  }
  const ql = q.toLowerCase();
  const qDigits = q.replace(/\D/g, "");

  const orders = await listOrders(1000);
  const matchedOrders = orders
    .filter((o) => {
      if (o.id.toLowerCase().includes(ql)) return true;
      if (qDigits.length >= 3 && o.customer.phone.replace(/\D/g, "").includes(qDigits)) return true;
      const name = `${o.customer.first} ${o.customer.last}`.toLowerCase();
      return name.includes(ql);
    })
    .slice(0, 5)
    .map((o) => ({
      id: o.id,
      status: o.status,
      total: o.total,
      name: `${o.customer.first} ${o.customer.last}`,
      phone: o.customer.phone,
      createdAt: o.createdAt,
    }));

  const products = await getCatalogProducts();
  const matchedProducts = products
    .filter(
      (p) =>
        p.id.toLowerCase().includes(ql) ||
        p.slug.toLowerCase().includes(ql) ||
        p.name.ar.includes(q) ||
        p.name.en.toLowerCase().includes(ql)
    )
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      nameAr: p.name.ar,
      nameEn: p.name.en,
      slug: p.slug,
      price: p.price,
      hidden: p.hidden ?? false,
    }));

  return NextResponse.json({ ok: true, orders: matchedOrders, products: matchedProducts });
}
