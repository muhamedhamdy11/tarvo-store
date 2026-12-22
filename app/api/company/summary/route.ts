import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getCatalogState } from "@/lib/catalog/store";
import { listOrders } from "@/lib/orders/store";
import { listAllReviews } from "@/lib/reviews/store";
import { listTaviEntries } from "@/lib/assistant/store";
import { getAccountingState, purchaseTotal } from "@/lib/accounting/store";
import { lowStockEntries } from "@/lib/data";
import type { Order } from "@/lib/orders/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Read-only business summary for TARVO Company OS (the AI company app).
 *
 * Auth: header `x-company-token` must match COMPANY_OS_TOKEN (server env).
 * Privacy: summaries only — never customer names, phones, emails or addresses.
 * Works on both backends automatically (Supabase in production, .data files
 * locally) because it calls the same store functions the dashboard uses.
 */

const NO_STORE = { "Cache-Control": "no-store" };

function tokenMatches(provided: string, expected: string) {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function cairoMonth(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  return `${year}-${month}`;
}

function cairoDay(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function round2(n: number) {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}

/** رابط الصورة المطلق (المتجر بيخزنها أحياناً مسار نسبي زي /media/...). */
function absoluteImage(src: string) {
  if (!src) return "";
  if (/^https?:\/\//i.test(src)) return src;
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://tarvo-store.vercel.app").replace(
    /\/+$/,
    ""
  );
  return `${base}${src.startsWith("/") ? "" : "/"}${src}`;
}

async function safe<T>(task: () => Promise<T>): Promise<T | null> {
  try {
    return await task();
  } catch (error) {
    console.error("[company-summary] store read failed", error);
    return null;
  }
}

export async function GET(request: Request) {
  const expected = process.env.COMPANY_OS_TOKEN?.trim() || "";
  if (!expected) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "COMPANY_OS_TOKEN مش مضبوط على سيرفر المتجر. ضيفه في متغيرات البيئة (محلياً وVercel) وأعد التشغيل.",
      },
      { status: 503, headers: NO_STORE }
    );
  }
  const provided = (request.headers.get("x-company-token") || "").trim();
  if (!provided || !tokenMatches(provided, expected)) {
    return NextResponse.json(
      { ok: false, error: "توكن الربط غير صحيح." },
      { status: 401, headers: NO_STORE }
    );
  }

  const now = new Date();
  const thisMonth = cairoMonth(now);
  const today = cairoDay(now);

  const [catalog, rawOrders, reviews, tavi, accounting] = await Promise.all([
    safe(getCatalogState),
    safe(() => listOrders(500)),
    safe(() => listAllReviews()),
    safe(() => listTaviEntries(40)),
    safe(getAccountingState),
  ]);

  /* --------------------------------- orders -------------------------------- */

  const orders = [...(rawOrders ?? [])].sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt))
  ) as Order[];

  const byStatus: Record<string, number> = {
    new: 0,
    packed: 0,
    shipped: 0,
    in_transit: 0,
    delivered: 0,
    returned: 0,
    cancelled: 0,
  };
  for (const order of orders) {
    byStatus[order.status] = (byStatus[order.status] ?? 0) + 1;
  }

  const activeOrders = orders.filter(
    (order) => order.status !== "cancelled" && order.status !== "returned"
  );
  const monthOrders = activeOrders.filter(
    (order) => cairoMonth(new Date(order.createdAt)) === thisMonth
  );
  const monthSales = round2(monthOrders.reduce((sum, order) => sum + (order.total || 0), 0));

  const ordersSummary = rawOrders
    ? {
        total: orders.length,
        byStatus,
        today: orders.filter((order) => cairoDay(new Date(order.createdAt)) === today).length,
        month: { orders: monthOrders.length, sales: monthSales },
        recent: orders.slice(0, 8).map((order) => ({
          id: order.id,
          status: order.status,
          total: order.total,
          createdAt: order.createdAt,
          governorate: order.customer?.governorate || order.customer?.city || "",
          items: (order.items || []).map(
            (item) =>
              `${item.name?.ar || item.name?.en || "قطعة"} — ${item.size} × ${item.qty}`
          ),
        })),
      }
    : null;

  /* -------------------------------- catalog -------------------------------- */

  const products = catalog?.products ?? [];
  const liveProducts = products.filter((product) => !product.hidden);
  const lowStock = liveProducts
    .flatMap((product) =>
      lowStockEntries(product).map((entry) => ({
        product: product.name.ar || product.name.en,
        color: entry.color.ar || entry.color.en,
        size: entry.size,
        qty: entry.qty,
      }))
    )
    .sort((a, b) => a.qty - b.qty);

  const catalogSummary = catalog
    ? {
        liveProducts: liveProducts.length,
        hiddenProducts: products.length - liveProducts.length,
        categories: catalog.categories.map((category) => category.label.ar || category.key),
        activePromos: catalog.promos
          .filter((promo) => promo.active)
          .map((promo) => ({
            code: promo.code,
            percent: promo.percent ?? null,
            amount: promo.amount ?? null,
            minItems: promo.minItems ?? null,
            expiresAt: promo.expiresAt ?? null,
          })),
        products: liveProducts.map((product) => ({
          slug: product.slug,
          name: product.name.ar || product.name.en,
          price: product.price,
          category: product.category,
          sizes: product.sizes,
          colors: product.colors.map((color) => color.name.ar || color.name.en),
          image: absoluteImage(product.image),
        })),
        lowStock: lowStock.slice(0, 12),
        lowStockCount: lowStock.length,
      }
    : null;

  const stockSummary = catalog
    ? {
        lowStock: lowStock.slice(0, 12),
        lowStockCount: lowStock.length,
        soldOutEntries: lowStock.filter((entry) => entry.qty === 0).length,
      }
    : null;

  /* -------------------------------- reviews -------------------------------- */

  const reviewItems = [...(reviews ?? [])].sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt))
  );
  const reviewsSummary = reviews
    ? {
        total: reviewItems.length,
        pending: reviewItems.filter((review) => !review.approved).length,
        averageRating: reviewItems.length
          ? round2(reviewItems.reduce((sum, review) => sum + (review.rating || 0), 0) / reviewItems.length)
          : 0,
        recent: reviewItems.slice(0, 6).map((review) => ({
          productId: review.productId,
          rating: review.rating,
          text: (review.text || "").slice(0, 280),
          approved: review.approved,
          createdAt: review.createdAt,
        })),
      }
    : null;

  /* --------------------------------- tavi ---------------------------------- */

  const taviEntries = tavi ?? [];
  const taviSummary = tavi
    ? {
        total: taviEntries.length,
        recent: taviEntries.slice(0, 8).map((entry) => ({
          ts: entry.ts,
          lang: entry.lang,
          question: (entry.user || "").slice(0, 240),
          answer: (entry.assistant || "").slice(0, 240),
        })),
      }
    : null;

  /* ------------------------------- accounting ------------------------------ */

  let accountingSummary = null;
  if (accounting) {
    const accounts = accounting.accounts.map((account) => {
      const balance = accounting.entries
        .filter((entry) => entry.accountId === account.id)
        .reduce(
          (sum, entry) => sum + (entry.direction === "in" ? entry.amount : -entry.amount),
          account.openingBalance || 0
        );
      return { name: account.name, balance: round2(balance) };
    });
    const monthEntries = accounting.entries.filter((entry) =>
      String(entry.date || "").startsWith(thisMonth)
    );
    const income = round2(
      monthEntries.filter((entry) => entry.direction === "in").reduce((sum, entry) => sum + entry.amount, 0)
    );
    const expenses = round2(
      monthEntries.filter((entry) => entry.direction === "out").reduce((sum, entry) => sum + entry.amount, 0)
    );
    const monthPurchases = round2(
      accounting.purchases
        .filter((purchase) => String(purchase.date || "").startsWith(thisMonth))
        .reduce((sum, purchase) => sum + purchaseTotal(purchase), 0)
    );
    accountingSummary = {
      accounts,
      month: { income, expenses, purchases: monthPurchases },
      suppliers: accounting.suppliers.length,
      purchases: accounting.purchases.length,
    };
  }

  return NextResponse.json(
    {
      ok: true,
      generatedAt: now.toISOString(),
      source: {
        supabase: Boolean(
          process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
        ),
        sections: {
          orders: Boolean(ordersSummary),
          catalog: Boolean(catalogSummary),
          stock: Boolean(stockSummary),
          reviews: Boolean(reviewsSummary),
          tavi: Boolean(taviSummary),
          accounting: Boolean(accountingSummary),
        },
      },
      orders: ordersSummary,
      catalog: catalogSummary,
      stock: stockSummary,
      reviews: reviewsSummary,
      tavi: taviSummary,
      accounting: accountingSummary,
    },
    { headers: NO_STORE }
  );
}
