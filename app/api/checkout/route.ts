import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { BRAND, adjustProductStock, promoAmount, stockOf } from "@/lib/data";
import { localizedNumber } from "@/lib/format";
import { getCatalogState, mutateCatalogState } from "@/lib/catalog/store";
import { appendNotification } from "@/lib/notifications/store";
import { createOrder, findOrderByIdempotencyKey, getOrder, listOrders, makeOrderId, updateOrder } from "@/lib/orders/store";
import { evaluateOrder, resolveProtection, riskFlagLabels } from "@/lib/orders/protection";
import { sendOrderEmails } from "@/lib/orders/email";
import { syncStockForStatus } from "@/lib/orders/stock";
import { fireAutomationEvent, orderEventData } from "@/lib/automation/webhook";
import { createPaymobPayment, paymobConfigured } from "@/lib/payments/paymob";
import { manualWallet } from "@/lib/manual-wallet";
import { shippingForGovernorate } from "@/lib/shipping";
import type { Order, OrderItem } from "@/lib/orders/types";

export const runtime = "nodejs";

/** Customer-facing rejection raised inside the atomic stock/promo reservation. */
class OrderRejected extends Error {
  constructor(
    public en: string,
    public ar: string,
    public status = 409
  ) {
    super(en);
  }
}

type IncomingItem = { id: string; size: string; color: string; qty: number };

type Body = {
  items?: IncomingItem[];
  customer?: {
    first?: string;
    last?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    governorate?: string;
    postal?: string;
  };
  // "express" is accepted only so pre-retirement cached checkouts don't break;
  // every new order is standard delivery.
  delivery?: "standard" | "express";
  payment?: "wallet" | "cod";
  promo?: string;
  note?: string;
  lang?: "ar" | "en";
  whatsappOptIn?: boolean;
};



const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;

/**
 * Lightweight in-memory throttle. Serverless instances each keep their own
 * counter, so treat this as a first line of defence, not a quota.
 */
const attempts = new Map<string, { count: number; resetAt: number }>();

function rateLimited(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 10 * 60_000 });
    if (attempts.size > 5000) {
      for (const [k, v] of attempts) {
        if (v.resetAt < now) attempts.delete(k);
      }
    }
    return false;
  }
  entry.count += 1;
  return entry.count > 12;
}

function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim();
  return ip || request.headers.get("x-real-ip") || "local";
}

/** Serialize work per idempotency key (single warm instance). */
const keyChains = new Map<string, Promise<unknown>>();
function withKeyLock<T>(key: string, task: () => Promise<T>): Promise<T> {
  const prev = keyChains.get(key) ?? Promise.resolve();
  const run = prev.then(task, task);
  const stored = run.catch(() => undefined);
  keyChains.set(key, stored);
  stored.then(() => {
    if (keyChains.get(key) === stored) keyChains.delete(key);
  });
  return run;
}

function clean(value: unknown, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function orderId() {
  // Cryptographically random (40-bit) — never derived from the clock.
  return `TRV-${randomBytes(5).toString("hex").toUpperCase()}`;
}

async function uniqueOrderId() {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const id = orderId();
    if (!(await getOrder(id))) return id;
  }
  return makeOrderId() + Math.random().toString(36).toUpperCase().slice(2, 4);
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const isAr = body.lang === "ar";
  const fail = (en: string, ar: string, status = 400) =>
    NextResponse.json({ ok: false, message: isAr ? ar : en }, { status });

  if (rateLimited(clientKey(request))) {
    return fail(
      "Too many attempts. Please wait a few minutes and try again.",
      "محاولات كتير في وقت قصير. استنى دقايق وجرب تاني.",
      429
    );
  }

  const rawIdempotencyKey = request.headers.get("idempotency-key") ?? "";
  const idempotencyKey = /^[A-Za-z0-9-]{8,80}$/.test(rawIdempotencyKey)
    ? rawIdempotencyKey
    : "";

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return fail("Your bag is empty.", "سلتك فاضية.");
  }
  if (body.items.length > 40) {
    return fail("Too many items.", "عدد القطع أكبر من المسموح.");
  }

  let subtotal = 0;
  let count = 0;
  const lines: Array<{ id: string; size: string; color: string; qty: number; price: number }> = [];
  const items: OrderItem[] = [];

  const catalogState = await getCatalogState();
  const catalog = catalogState.products;

  if (catalogState.settings.orderingPaused === true) {
    return fail(
      "We've paused new orders for a short while. Please try again soon, or message us on WhatsApp and we'll help.",
      "وقفنا استقبال الأوردرات الجديدة شوية. جرب تاني قريب، أو كلّمنا على واتساب وهنساعدك.",
      503
    );
  }

  for (const raw of body.items) {
    const product = catalog.find((p) => p.id === clean(raw.id, 40) && !p.hidden);
    const qty = Math.floor(Number(raw.qty));
    if (!product) {
      return fail("A piece in your bag is unavailable.", "في قطعة في سلتك مش متاحة دلوقتي.");
    }
    if (!Number.isFinite(qty) || qty < 1 || qty > 9) {
      return fail("Invalid quantity.", "الكمية غير صحيحة.");
    }
    const size = clean(raw.size, 20);
    const color = clean(raw.color, 40);
    if (!product.sizes.includes(size)) {
      return fail("Invalid size.", "المقاس غير صحيح.");
    }
    if (product.soldOutSizes?.includes(size)) {
      return fail("This size is sold out.", "المقاس ده خلص.");
    }
    const colorOption = product.colors.find((c) => c.name.en === color);
    if (!colorOption) {
      return fail("Invalid colour.", "اللون غير صحيح.");
    }
    const trackedStock = stockOf(colorOption, size);
    if (trackedStock !== undefined && qty > trackedStock) {
      return fail(
        "Only a few left in this size — please reduce the quantity.",
        "الكمية اللي طلبتها أكبر من المتاح بالمقاس ده — قلّلها شوية."
      );
    }
    subtotal += product.price * qty;
    count += qty;
    lines.push({ id: product.id, size, color, qty, price: product.price });
    items.push({
      id: product.id,
      slug: product.slug,
      name: product.name,
      size,
      color: colorOption.name,
      hex: colorOption.hex,
      qty,
      price: product.price,
    });
  }

  const customer = body.customer || {};
  const first = clean(customer.first, 80);
  const last = clean(customer.last, 80);
  const email = clean(customer.email, 160);
  const phone = clean(customer.phone, 30).replace(/[\s-]/g, "");
  const address = clean(customer.address, 300);
  const city = clean(customer.city, 80);
  const governorate = clean(customer.governorate, 80);
  const postal = clean(customer.postal, 20);

  if (!first || !last || !address || !city || !governorate) {
    return fail("Please complete the delivery details.", "كمّل بيانات التوصيل.");
  }
  if (!EMAIL_RE.test(email)) {
    return fail("Please enter a valid email.", "اكتب إيميل صحيح.");
  }
  if (!PHONE_RE.test(phone)) {
    return fail(
      "Please enter a valid Egyptian mobile number.",
      "اكتب رقم موبايل مصري صحيح."
    );
  }

  // One delivery option only: standard (1–3 working days Cairo & Giza,
  // 3–5 elsewhere). Any legacy "express" value from a cached page is ignored.
  const delivery = "standard" as const;
  // Cash on delivery or mobile wallet only — cards are not offered.
  if ((body.payment as string | undefined) === "card") {
    return fail(
      "Card payments aren't available. Choose cash on delivery or mobile wallet.",
      "الدفع بالكارت مش متاح. اختار الدفع عند الاستلام أو المحفظة الإلكترونية."
    );
  }
  const payment = body.payment === "wallet" ? "wallet" : "cod";

  const promo = clean(body.promo, 30).toUpperCase();
  let discount = 0;
  if (promo) {
    const rule = catalogState.promos.find((p) => p.code === promo);
    const expired = Boolean(
      rule?.expiresAt && Date.parse(rule.expiresAt) < Date.now()
    );
    const exhausted = Boolean(
      rule?.maxUses && (rule.usedCount ?? 0) >= rule.maxUses
    );
    if (!rule || !rule.active || expired || exhausted) {
      return fail("Invalid promo code.", "كود الخصم غير صحيح.");
    }
    if (rule.minItems && count < rule.minItems) {
      const min = rule.minItems;
      return fail(
        `This promo needs at least ${min} ${min === 1 ? "piece" : "pieces"}.`,
        min === 1
          ? "الكود ده محتاج قطعة واحدة على الأقل."
          : min === 2
            ? "الكود ده محتاج قطعتين على الأقل."
            : `الكود ده محتاج ${localizedNumber(min, "ar")} قطع على الأقل.`
      );
    }
    discount = promoAmount(rule, subtotal);
  }

  const afterDiscount = subtotal - discount;
  const fees = catalogState.settings;
  const standardShipping = shippingForGovernorate(fees, governorate, subtotal);
  const deliveryFee =
    fees.freeShippingThreshold && subtotal >= fees.freeShippingThreshold
      ? 0
      : standardShipping;
  const codFee = payment === "cod" ? fees.codFee : 0;
  const total = Math.max(0, afterDiscount + deliveryFee + codFee);

  // Only "demo" and "paymob" are live modes. Demo (the default) takes cash on
  // delivery; online wallet unlocks with Paymob keys. Independently, the owner
  // can enable a manual Etisalat Cash wallet (dashboard settings) as a backup:
  // Paymob handles the wallet whenever it is configured, otherwise the manual
  // transfer flow is used. Never record a fake paid order.
  const mode = (process.env.PAYMENT_MODE || "demo").toLowerCase() === "paymob" ? "paymob" : "demo";
  const manualWalletInfo = manualWallet(catalogState.settings);
  const usePaymobWallet =
    mode === "paymob" && payment === "wallet" && paymobConfigured();
  const useManualWallet =
    payment === "wallet" && !usePaymobWallet && manualWalletInfo.active;

  if (mode === "demo" && payment !== "cod" && !useManualWallet) {
    return fail(
      "Cash on delivery is the only payment method available right now. Choose cash on delivery at checkout.",
      "الدفع عند الاستلام بس هو المتاح دلوقتي. اختار الدفع عند الاستلام وقت الطلب.",
      503
    );
  }

  if (mode === "paymob" && payment === "wallet" && !usePaymobWallet && !useManualWallet) {
    return fail(
      "Mobile wallet payment is not configured yet. Add PAYMOB_INTEGRATION_ID_WALLET.",
      "الدفع بالمحفظة الإلكترونية لسه مش متظبط. ضيف إعدادات Paymob للمحفظة الأول.",
      503
    );
  }

  const createdAt = new Date().toISOString();
  // Cash on delivery is real money collected by the courier — it is never a
  // demo order even while online payments still run in demo mode. Manual
  // wallet orders are kept "pending" until the owner confirms the transfer.
  const orderMode = payment === "cod" ? "cod" : usePaymobWallet ? "paymob" : "manual";

  // Order-protection engine: blacklist refuses the order outright; softer
  // rules flag it and alert the owner immediately (order still goes through).
  const protection = evaluateOrder({
    orders: await listOrders(2000).catch(() => []),
    customer: { phone, email },
    payment,
    total,
    items,
    config: resolveProtection(catalogState.settings),
  });
  if (protection.blocked) {
    return fail(
      "We couldn't accept this order. Please message us on WhatsApp and we'll help you complete it.",
      "مقدرناش نقبل الطلب ده. كلّمنا على واتساب وهنساعدك تكمّله.",
      403
    );
  }
  const risk = protection.risk;

  const createOnce = async (): Promise<Order> => {
    // Atomically re-validate and reserve stock + promo usage against the
    // fresh catalog. Concurrent checkouts for the last piece: only the first
    // reservation commits, the other gets a clean "sold out" answer (never a
    // silent clamp to zero) and no order is saved.
    const reservationItems = lines.map((l) => ({
      id: l.id,
      size: l.size,
      colorEn: l.color,
      qty: l.qty,
    }));
    let reservedWrite = false;
    const reserve = await mutateCatalogState((state): {
      next: typeof state | null;
      result:
        | {
            ok: true;
            wrote: boolean;
            soldOut?: { name?: { en: string; ar: string }; color: string; size: string }[];
          }
        | { ok: false; en: string; ar: string };
    } => {
      for (const l of lines) {
        const product = state.products.find((p) => p.id === l.id);
        if (!product || product.hidden) {
          return {
            next: null,
            result: {
              ok: false as const,
              en: "A piece in your bag is no longer available. Please review your bag.",
              ar: "في قطعة في سلتك مش متاحة دلوقتي. راجع سلتك تاني.",
            },
          };
        }
        if (product.soldOutSizes?.includes(l.size)) {
          return {
            next: null,
            result: { ok: false as const, en: "This size is sold out.", ar: "المقاس ده خلص." },
          };
        }
        const colorOption = product.colors.find((c) => c.name.en === l.color);
        if (!colorOption) {
          return {
            next: null,
            result: { ok: false as const, en: "Invalid colour.", ar: "اللون غير صحيح." },
          };
        }
        const left = stockOf(colorOption, l.size);
        if (left !== undefined && l.qty > left) {
          return {
            next: null,
            result: {
              ok: false as const,
              en:
                left === 0
                  ? "This size just sold out. Please remove it from your bag to continue."
                  : `Only ${left} left in this size — please reduce the quantity.`,
              ar:
                left === 0
                  ? "المقاس ده خلص دلوقتي. شيله من سلتك عشان تكمّل."
                  : `فاضل ${localizedNumber(left, "ar")} بس بالمقاس ده — قلّل الكمية.`,
            },
          };
        }
        if (product.price !== l.price) {
          return {
            next: null,
            result: {
              ok: false as const,
              en: "A price changed while you were checking out. Please review your bag and try again.",
              ar: "في سعر اتغيّر وإنت بتكمّل الطلب. راجع سلتك وجرب تاني.",
            },
          };
        }
      }

      let freshPromo: (typeof state.promos)[number] | undefined;
      if (promo) {
        const rule = state.promos.find((p) => p.code === promo);
        const expired = Boolean(rule?.expiresAt && Date.parse(rule.expiresAt) < Date.now());
        const exhausted = Boolean(rule?.maxUses && (rule.usedCount ?? 0) >= rule.maxUses);
        if (!rule || !rule.active || expired || exhausted) {
          return {
            next: null,
            result: { ok: false as const, en: "Invalid promo code.", ar: "كود الخصم غير صحيح." },
          };
        }
        if (promoAmount(rule, subtotal) !== discount) {
          return {
            next: null,
            result: {
              ok: false as const,
              en: "This promo code changed while you were checking out. Please review your bag and try again.",
              ar: "كود الخصم اتغيّر وإنت بتكمّل الطلب. راجع سلتك وجرب تاني.",
            },
          };
        }
        freshPromo = rule;
      }

      const beforeStock = lines.map((l) => {
        const product = state.products.find((p) => p.id === l.id);
        const colorOption = product?.colors.find((c) => c.name.en === l.color);
        return {
          id: l.id,
          size: l.size,
          color: l.color,
          name: product?.name,
          before: colorOption ? stockOf(colorOption, l.size) : undefined,
        };
      });

      const adj = adjustProductStock(state.products, reservationItems, -1);
      // Sizes this order took from "a few" to "none": the owner hears about
      // those now, not from the 9pm digest.
      const soldOut = beforeStock
        .filter((row) => typeof row.before === "number" && row.before > 0)
        .filter((row) => {
          const product = adj.products.find((p) => p.id === row.id);
          const colorOption = product?.colors.find((c) => c.name.en === row.color);
          return stockOf(colorOption, row.size) === 0;
        })
        .map((row) => ({ name: row.name, color: row.color, size: row.size }));
      if (!adj.changed && !freshPromo) {
        return { next: null, result: { ok: true, wrote: false, soldOut } };
      }
      const next = {
        ...state,
        products: adj.products,
        promos: freshPromo
          ? state.promos.map((p) =>
              p.code === freshPromo!.code
                ? { ...p, usedCount: (p.usedCount ?? 0) + 1 }
                : p
            )
          : state.promos,
      };
      return { next, result: { ok: true, wrote: true, soldOut } };
    });

    if (!reserve.ok) throw new OrderRejected(reserve.en, reserve.ar);
    reservedWrite = reserve.wrote;

    for (const hit of reserve.soldOut ?? []) {
      await appendNotification({
        type: "stock",
        title: {
          en: `Sold out: ${hit.name?.en || hit.color} — ${hit.size}`,
          ar: `خلص من المخزون: ${hit.name?.ar || hit.color} — ${hit.size}`,
        },
        body: `${hit.color} / ${hit.size}`,
        link: "/admin/stock",
      });
    }

    const rollbackReservation = async () => {
      if (!reservedWrite) return;
      reservedWrite = false;
      await mutateCatalogState((state) => {
        const adj = adjustProductStock(state.products, reservationItems, 1);
        const promos = promo
          ? state.promos.map((p) =>
              p.code === promo && (p.usedCount ?? 0) > 0
                ? { ...p, usedCount: (p.usedCount ?? 1) - 1 }
                : p
            )
          : state.promos;
        const promosChanged = promo
          ? state.promos.some((p, i) => p.usedCount !== promos[i].usedCount)
          : false;
        return {
          next:
            adj.changed || promosChanged
              ? { ...state, products: adj.products, promos }
              : null,
          result: null,
        };
      }).catch((error) =>
        console.error("[checkout] reservation rollback failed", error)
      );
    };

    let oid: string;
    try {
      oid = await uniqueOrderId();
    } catch (error) {
      await rollbackReservation();
      throw error;
    }
    const ord: Order = {
      id: oid,
      createdAt,
      updatedAt: createdAt,
      status: "new",
      paymentStatus: payment === "cod" ? "cod" : "pending",
      mode: orderMode,
      lang: body.lang === "en" ? "en" : "ar",
      items,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      customer: { first, last, email, phone, address, city, governorate, postal },
      delivery,
      payment,
      promo,
      note: clean(body.note, 500),
      whatsappOptIn: body.whatsappOptIn === true,
      ...(useManualWallet
        ? {
            walletNumber: manualWalletInfo.number,
            ...(manualWalletInfo.name ? { walletName: manualWalletInfo.name } : {}),
          }
        : {}),
      subtotal,
      discount,
      deliveryFee,
      codFee,
      total,
      emails: { customer: false, owner: false },
      statusHistory: [{ status: "new", at: createdAt }],
      ...(risk ? { risk } : {}),
    };
    try {
      await createOrder(ord);
    } catch (error) {
      // Never keep stock held / promo burned for an order that wasn't saved.
      await rollbackReservation();
      throw error;
    }
    await appendNotification({
      type: "order",
      title: useManualWallet
        ? {
            en: `New order ${oid} — ${total} EGP (wallet transfer pending)`,
            ar: `طلب جديد ${oid} — ${total} ج.م (تحويل محفظة بانتظار التأكيد)`,
          }
        : {
            en: `New order ${oid} — ${total} EGP`,
            ar: `طلب جديد ${oid} — ${total} ج.م`,
          },
      body: `${first} ${last} · ${phone}`,
      link: `/admin/orders/${oid}`,
    }).catch((error) => console.error("[checkout] notification failed", error));
    if (risk) {
      await appendNotification({
        type: "risk",
        title: {
          en: `Order ${oid} needs a quick check — ${total} EGP`,
          ar: `الأوردر ${oid} محتاج مراجعة سريعة — ${total} ج.م`,
        },
        body: `${first} ${last} · ${phone} — ${riskFlagLabels(risk.flags, "ar").join(" · ")}`,
        link: `/admin/orders/${oid}`,
      }).catch((error) => console.error("[checkout] risk notification failed", error));
    }
    return ord;
  };

  let order: Order;
  let duplicate = false;
  try {
    if (idempotencyKey) {
      order = await withKeyLock(idempotencyKey, async () => {
        const found = await findOrderByIdempotencyKey(idempotencyKey);
        if (found) {
          duplicate = true;
          return found;
        }
        return createOnce();
      });
    } else {
      order = await createOnce();
    }
  } catch (error) {
    if (error instanceof OrderRejected) {
      return fail(error.en, error.ar, error.status);
    }
    console.error("[checkout] order store failed", error);
    return fail(
      "We couldn't save your order, so nothing was charged. Please try again, or message us on WhatsApp.",
      "مقدرناش نحفظ أوردرك، ومفيش أي مبلغ اتخصم. جرب تاني أو كلّمنا واتساب.",
      503
    );
  }

  if (!duplicate) {
    fireAutomationEvent("order.created", orderEventData(order));
  }

  const id = order.id;
  const snapshot = duplicate
    ? {
        id: order.id,
        createdAt: order.createdAt,
        lines: order.items.map((i) => ({
          id: i.id,
          size: i.size,
          color: i.color.en,
          qty: i.qty,
          price: i.price,
        })),
        customer: order.customer,
        delivery: order.delivery,
        payment: order.payment,
        promo: order.promo,
        note: order.note,
        subtotal: order.subtotal,
        discount: order.discount,
        deliveryFee: order.deliveryFee,
        codFee: order.codFee,
        total: order.total,
        mode: order.mode,
      }
    : {
        id,
        createdAt,
        lines,
        customer: { first, last, email, phone, address, city, governorate, postal },
        delivery,
        payment,
        promo,
        note: order.note,
        subtotal,
        discount,
        deliveryFee,
        codFee,
        total,
        mode: orderMode,
      };

  // Paymob mobile wallet: redirect to the wallet payment URL. The order is
  // only marked paid when the signed webhook confirms the amount.
  if (usePaymobWallet && !duplicate) {
    const pay = await createPaymobPayment(order);
    if (!pay.ok) {
      // Release the reserved stock/promo and cancel the unpaid order so a
      // failed gateway hand-off doesn't leave a phantom pending order.
      await updateOrder(id, { status: "cancelled" }).catch((error) =>
        console.error("[checkout] could not cancel unpaid paymob order", error)
      );
      await syncStockForStatus(order, "new", "cancelled");
      return fail(
        pay.code === "network"
          ? "Payment provider unreachable. Please try again in a moment."
          : "Payment could not be started. Please try again or choose another method.",
        pay.code === "network"
          ? "بوابة الدفع مش متاحة دلوقتي. جرب تاني بعد شوية."
          : "مقدرناش نبدأ عملية الدفع. جرب تاني أو اختار طريقة دفع تانية.",
        502
      );
    }
    return NextResponse.json({
      ok: true,
      orderId: id,
      mode: "paymob",
      paymentStatus: order.paymentStatus,
      checkoutUrl: pay.redirectUrl,
      snapshot,
    });
  }

  let emailed = false;
  if ((mode === "demo" || useManualWallet || payment === "cod") && !duplicate) {
    const result = await sendOrderEmails(order);
    emailed = result.customer;
    if (result.customer || result.owner) {
      await updateOrder(id, { emails: result }).catch((error) =>
        console.error("[checkout] could not record email status", error)
      );
    }
  }

  // Demo / COD orders — no online charge is made.
  return NextResponse.json({
    ok: true,
    orderId: id,
    mode: orderMode,
    duplicate,
    total,
    paymentStatus: order.paymentStatus,
    emailed,
    snapshot,
  });
}
