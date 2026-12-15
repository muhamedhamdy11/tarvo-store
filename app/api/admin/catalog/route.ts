import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import {
  getCatalogState,
  resetCatalogState,
  saveCatalogState,
} from "@/lib/catalog/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const state = await getCatalogState();
  return NextResponse.json({
    ok: true,
    products: state.products,
    categories: state.categories,
    promos: state.promos,
    settings: state.settings,
  });
}

export async function PUT(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  let body: {
    products?: unknown;
    categories?: unknown;
    promos?: unknown;
    settings?: unknown;
    reset?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  try {
    const saved =
      body.reset === true
        ? await resetCatalogState()
        : await saveCatalogState({
            products: body.products ?? (await getCatalogState()).products,
            categories: body.categories,
            promos: body.promos,
            settings: body.settings,
          });
    return NextResponse.json({
      ok: true,
      products: saved.products,
      categories: saved.categories,
      promos: saved.promos,
      settings: saved.settings,
    });
  } catch (error) {
    console.error("[catalog] save failed", error);
    return NextResponse.json({ ok: false, code: "save_failed" }, { status: 500 });
  }
}
