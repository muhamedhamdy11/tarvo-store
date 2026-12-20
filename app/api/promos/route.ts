import { NextResponse } from "next/server";
import { getCatalogState } from "@/lib/catalog/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public list of currently active promo rules for the cart. Promo codes are
 * no longer serialised into page HTML (RSC payload); the client fetches the
 * active set after hydration instead. Paused/expired codes are never listed.
 */
export async function GET() {
  const state = await getCatalogState();
  const now = Date.now();
  const promos = state.promos
    .filter(
      (p) =>
        p.active &&
        !(p.expiresAt && Date.parse(p.expiresAt) < now) &&
        Boolean(p.amount || p.percent)
    )
    .map((p) => ({
      code: p.code,
      active: true,
      ...(p.amount ? { amount: p.amount } : { percent: p.percent }),
      ...(p.minItems ? { minItems: p.minItems } : {}),
      ...(p.expiresAt ? { expiresAt: p.expiresAt } : {}),
    }));

  return NextResponse.json(
    { ok: true, promos },
    { headers: { "Cache-Control": "no-store" } }
  );
}
