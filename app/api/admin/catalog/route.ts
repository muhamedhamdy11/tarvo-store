import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { getCatalogProducts, saveCatalogProducts } from "@/lib/catalog/store";
import { PRODUCTS } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const products = await getCatalogProducts();
  return NextResponse.json({ ok: true, products });
}

export async function PUT(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  let body: { products?: unknown; reset?: unknown };
  try {
    body = (await request.json()) as { products?: unknown; reset?: unknown };
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  try {
    const saved =
      body.reset === true
        ? await saveCatalogProducts(PRODUCTS)
        : await saveCatalogProducts(body.products);
    return NextResponse.json({ ok: true, products: saved });
  } catch (error) {
    console.error("[catalog] save failed", error);
    return NextResponse.json({ ok: false, code: "save_failed" }, { status: 500 });
  }
}
