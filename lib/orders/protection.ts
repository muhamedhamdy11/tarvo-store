import { DEFAULT_PROTECTION, type ProtectionConfig } from "@/lib/data";
import type { Order, OrderRisk, OrderStatus } from "./types";
import { normalizeEmail, normalizePhone } from "./phone";

/**
 * Order-protection engine — runs at checkout and stores its verdict on the
 * order. It is deterministic, server-side and cost-free:
 *
 *   Hard block (order refused):
 *     • customer phone or email is on the owner's blacklist
 *   Flags (order still goes through, owner gets an instant alert):
 *     • first_order_cod_cap   first-ever COD order above the configured cap
 *     • high_value_cod        any COD order at/above the high-value threshold
 *     • repeat_customer       N+ orders from the same phone in the window
 *     • high_return_rate      half or more of past decided orders were cancelled/returned
 *     • possible_duplicate    same phone + same basket within the last 30 minutes
 *
 * Blacklisted customers are refused before an order row is created, so they
 * can never consume stock or promo uses.
 */

export type ProtectionVerdict =
  | { blocked: true; code: "blacklisted"; risk?: undefined }
  | { blocked: false; code: null; risk?: OrderRisk };

/** Statuses that count as a lost/returned order when judging a customer. */
const LOST_STATUSES: OrderStatus[] = ["cancelled", "returned"];

export function resolveProtection(settings?: { protection?: ProtectionConfig } | null): ProtectionConfig {
  return { ...DEFAULT_PROTECTION, ...(settings?.protection ?? {}) };
}

function orderMatchesCustomer(order: Order, phone: string, email: string): boolean {
  if (phone && normalizePhone(order.customer.phone) === phone) return true;
  if (email && normalizeEmail(order.customer.email) === email) return true;
  return false;
}

export type CustomerStats = {
  total: number;
  decided: number;
  lost: number;
  recentOrders: number;
  firstOrderAt: string | null;
};

export function customerStats(
  orders: Order[],
  phone: string,
  email: string,
  now = Date.now(),
  windowDays = 7
): CustomerStats {
  const windowStart = now - windowDays * 24 * 60 * 60 * 1000;
  let total = 0;
  let decided = 0;
  let lost = 0;
  let recentOrders = 0;
  let firstOrderAt: string | null = null;
  for (const o of orders) {
    if (!orderMatchesCustomer(o, phone, email)) continue;
    // Demo orders are test artefacts and never count against a customer
    // (not as a "first order", a repeat or a return).
    if (o.mode === "demo") continue;
    total += 1;
    const ts = Date.parse(o.createdAt);
    if (Number.isFinite(ts) && ts >= windowStart) recentOrders += 1;
    if (!firstOrderAt || o.createdAt < firstOrderAt) firstOrderAt = o.createdAt;
    if (LOST_STATUSES.includes(o.status)) {
      decided += 1;
      lost += 1;
    } else if (o.status === "delivered") {
      decided += 1;
    }
  }
  return { total, decided, lost, recentOrders, firstOrderAt };
}

function basketSignature(items: Array<{ id: string; size: string; color: { en: string }; qty: number }>): string {
  return items
    .map((i) => `${i.id}|${i.size}|${i.color.en}|${i.qty}`)
    .sort()
    .join(";");
}

export function evaluateOrder(input: {
  orders: Order[];
  customer: { phone: string; email: string };
  payment: string;
  total: number;
  items: Array<{ id: string; size: string; color: { en: string }; qty: number }>;
  config: ProtectionConfig;
  now?: number;
}): ProtectionVerdict {
  const { orders, customer, payment, total, items, config } = input;
  const now = input.now ?? Date.now();
  const phone = normalizePhone(customer.phone);
  const email = normalizeEmail(customer.email);

  if (config.blacklist.length > 0) {
    const blacklisted = config.blacklist.some((entry) => {
      if (entry.includes("@")) return entry === email;
      return entry === phone;
    });
    if (blacklisted) {
      return { blocked: true, code: "blacklisted" };
    }
  }

  if (!config.enabled) {
    return { blocked: false, code: null };
  }

  const stats = customerStats(orders, phone, email, now, config.repeatWindowDays);
  const flags: OrderRisk["flags"] = [];

  if (payment === "cod") {
    if (config.firstOrderCodCap > 0 && stats.total === 0 && total > config.firstOrderCodCap) {
      flags.push("first_order_cod_cap");
    }
    if (config.highValueCod > 0 && total >= config.highValueCod) {
      flags.push("high_value_cod");
    }
  }
  if (config.repeatThreshold > 0 && stats.recentOrders + 1 >= config.repeatThreshold) {
    flags.push("repeat_customer");
  }
  if (stats.decided >= 2 && stats.lost / stats.decided >= 0.5) {
    flags.push("high_return_rate");
  }
  if (payment === "cod") {
    const signature = basketSignature(items);
    const duplicate = orders.some((o) => {
      if (!orderMatchesCustomer(o, phone, email)) return false;
      if (o.status === "cancelled" || o.status === "returned" || o.mode === "demo") return false;
      const ts = Date.parse(o.createdAt);
      if (!Number.isFinite(ts) || now - ts > 30 * 60 * 1000) return false;
      return basketSignature(o.items) === signature;
    });
    if (duplicate) flags.push("possible_duplicate");
  }

  if (flags.length === 0) return { blocked: false, code: null };

  const high =
    flags.includes("high_return_rate") ||
    flags.includes("possible_duplicate") ||
    flags.includes("high_value_cod") ||
    flags.includes("first_order_cod_cap");
  return {
    blocked: false,
    code: null,
    risk: {
      level: high ? "high" : "watch",
      flags,
      evaluatedAt: new Date(now).toISOString(),
    },
  };
}

export const RISK_FLAG_COPY: Record<string, { ar: string; en: string }> = {
  first_order_cod_cap: {
    ar: "أول أوردر كاش أعلى من الحد المسموح",
    en: "First COD order above the first-order cap",
  },
  high_value_cod: {
    ar: "أوردر كاش بمبلغ كبير",
    en: "High-value COD order",
  },
  repeat_customer: {
    ar: "أوردرات متكررة في وقت قصير",
    en: "Repeated orders in a short window",
  },
  high_return_rate: {
    ar: "نسبة إلغاء/رفض عالية قبل كده",
    en: "High previous cancel/return rate",
  },
  possible_duplicate: {
    ar: "ممكن يكون طلب مكرر خلال نص ساعة",
    en: "Possible duplicate order within 30 minutes",
  },
};

export const RETURN_REASON_COPY: Record<string, { ar: string; en: string }> = {
  refused: { ar: "رفض عند الباب", en: "Refused at the door" },
  no_answer: { ar: "مردّش / مش موجود", en: "No answer / unreachable" },
  wrong_address: { ar: "عنوان غلط", en: "Wrong address" },
  changed_mind: { ar: "غيّر رأيه", en: "Changed mind" },
  damaged: { ar: "تالف أو عيب", en: "Damaged or faulty" },
  courier_return: { ar: "مرتجع من شركة الشحن", en: "Returned by courier" },
  other: { ar: "سبب تاني", en: "Other" },
};

export type ReturnStats = {
  totalReturned: number;
  lostValue: number;
  byReason: Array<{ reason: string; count: number; value: number }>;
  decidedOrders: number;
  returnRatePct: number;
};

export function returnStats(orders: Order[]): ReturnStats {
  const real = orders.filter((o) => o.mode !== "demo");
  const returned = real.filter((o) => o.status === "returned");
  const decided = real.filter((o) => o.status === "delivered" || o.status === "returned" || o.status === "cancelled");
  const map = new Map<string, { count: number; value: number }>();
  let lostValue = 0;
  for (const o of returned) {
    const reason = o.returnInfo?.reason ?? "other";
    const cur = map.get(reason) ?? { count: 0, value: 0 };
    cur.count += 1;
    cur.value += o.total;
    map.set(reason, cur);
    lostValue += o.total;
  }
  return {
    totalReturned: returned.length,
    lostValue,
    byReason: [...map.entries()]
      .map(([reason, v]) => ({ reason, count: v.count, value: v.value }))
      .sort((a, b) => b.count - a.count),
    decidedOrders: decided.length,
    returnRatePct:
      decided.length > 0
        ? Math.round((returned.length / decided.length) * 1000) / 10
        : 0,
  };
}

export function riskFlagLabels(flags: string[], lang: "ar" | "en"): string[] {
  return flags.map((f) => RISK_FLAG_COPY[f]?.[lang] ?? f);
}

export function returnReasonLabels(reason: string | undefined, lang: "ar" | "en"): string {
  if (!reason) return "";
  return RETURN_REASON_COPY[reason]?.[lang] ?? reason;
}
