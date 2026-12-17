import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { BRAND, adjustProductStock, promoAmount, stockOf } from "@/lib/data";
import { localizedNumber } from "@/lib/format";
import { getCatalogState, saveCatalogState } from "@/lib/catalog/store";
import { appendNotification } from "@/lib/notifications/store";
import { createOrder, findOrderByIdempotencyKey, getOrder, listOrders, makeOrderId, updateOrder } from "@/lib/orders/store";
import { evaluateOrder, resolveProtection, riskFlagLabels } from "@/lib/orders/protection";
import { sendOrderEmails } from "@/lib/orders/email";
import { fireAutomationEvent, orderEventData } from "@/lib/automation/webhook";
import { createPaymobPayment, paymobConfigured } from "@/lib/payments/paymob";
import type { Order, OrderItem } from "@/lib/orders/types";

export const runtime = "nodejs";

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
  delivery?: "standard" | "express";
  payment?: "card" | "wallet" | "cod";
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

  const delivery = body.delivery === "express" ? "express" : "standard";
  const payment =
    body.payment === "wallet" || body.payment === "cod" ? body.payment : "card";

  const promo = clean(body.promo, 30).toUpperCase();
  let discount = 0;
  let promoDef: (typeof catalogState.promos)[number] | undefined;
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
    promoDef = rule;
    discount = promoAmount(rule, subtotal);
  }

  const afterDiscount = subtotal - discount;
  const fees = catalogState.settings;
  const standardShipping = fees.shippingFlat;
  const deliveryFee = delivery === "express" ? fees.expressFee : standardShipping;
  const codFee = payment === "cod" ? fees.codFee : 0;
  const total = Math.max(0, afterDiscount + deliveryFee + codFee);

  const mode = (process.env.PAYMENT_MODE || "demo").toLowerCase();

  // Demo mode: cash on delivery only — never record a fake card/wallet
  // order as if it were paid. Online methods unlock with the gateway.
  if (mode === "demo" && payment !== "cod") {
    return fail(
      "Cash on delivery is the only payment method available right now.",
      "الدفع عند الاستلام بس هو المتاح دلوقتي — الكارت والمحفظة لسه بيجهّزوا.",
      503
    );
  }

  if (mode === "paymob" && payment !== "cod") {
    const method = payment === "wallet" ? "wallet" : "card";
    if (!paymobConfigured(method)) {
      return fail(
        method === "card"
          ? "Card payment is not configured yet. Add PAYMOB_INTEGRATION_ID_CARD and PAYMOB_IFRAME_ID."
          : "Wallet payment is not configured yet. Add PAYMOB_INTEGRATION_ID_WALLET.",
        method === "card"
          ? "الدفع بالكارت لسه مش متظبط. ضيف إعدادات Paymob للكارت الأول."
          : "الدفع بالمحفظة لسه مش متظبط. ضيف إعدادات Paymob للمحفظة الأول.",
        503
      );
    }
  }

  if (mode === "stripe" && !process.env.STRIPE_SECRET_KEY) {
    return fail(
      "Payments are not configured yet. Set STRIPE_SECRET_KEY.",
      "الدفع مش متظبط لحد الآن. ضيف مفتاح Stripe الأول.",
      503
    );
  }

  const createdAt = new Date().toISOString();
  // Cash on delivery is real money collected by the courier — it is never a
  // demo order even while online payments still run in demo mode.
  const orderMode = payment === "cod" ? "cod" : mode;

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
    const oid = await uniqueOrderId();
    const ord: Order = {
      id: oid,
      createdAt,
      updatedAt: createdAt,
      status: "new",
      paymentStatus:
        payment === "cod" ? "cod" : mode === "demo" ? "demo" : "pending",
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
      subtotal,
      discount,
      deliveryFee,
      codFee,
      total,
      emails: { customer: false, owner: false },
      statusHistory: [{ status: "new", at: createdAt }],
      ...(risk ? { risk } : {}),
    };
    await createOrder(ord);
    // One catalog save for both side-effects: promo usage + stock reserve.
    const stockAdj = adjustProductStock(
      catalogState.products,
      ord.items.map((i) => ({
        id: i.id,
        size: i.size,
        colorEn: i.color.en,
        colorHex: i.hex,
        qty: i.qty,
      })),
      -1
    );
    if (promoDef || stockAdj.changed) {
      await saveCatalogState({
        products: stockAdj.products,
        categories: catalogState.categories,
        promos: catalogState.promos.map((p) =>
          promoDef && p.code === promoDef.code
            ? { ...p, usedCount: (p.usedCount ?? 0) + 1 }
            : p
        ),
      }).catch((error) =>
        console.error("[checkout] promo/stock save failed", error)
      );
    }
    await appendNotification({
      type: "order",
      title: {
        en: `New order ${oid} — ${total} EGP`,
        ar: `طلب جديد ${oid} — ${total} ج.م`,
      },
      body: `${first} ${last} · ${phone}`,
      link: `/admin/orders/${oid}`,
    });
    if (risk) {
      await appendNotification({
        type: "risk",
        title: {
          en: `Order ${oid} needs a quick check — ${total} EGP`,
          ar: `الأوردر ${oid} محتاج مراجعة سريعة — ${total} ج.م`,
        },
        body: `${first} ${last} · ${phone} — ${riskFlagLabels(risk.flags, "ar").join(" · ")}`,
        link: `/admin/orders/${oid}`,
      });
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

  if (mode === "stripe" && payment !== "cod" && !duplicate) {
    const key = process.env.STRIPE_SECRET_KEY;
    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ||
      request.headers.get("origin") ||
      "http://localhost:3000";

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("success_url", `${origin}/checkout/success?order=${id}&paid=1`);
    params.set("cancel_url", `${origin}/checkout?cancelled=1`);
    params.set("customer_email", email);
    params.set("client_reference_id", id);
    params.set("metadata[order_id]", id);
    params.set("line_items[0][quantity]", "1");
    params.set("line_items[0][price_data][currency]", "egp");
    params.set(
      "line_items[0][price_data][unit_amount]",
      String(Math.round(total * 100))
    );
    params.set(
      "line_items[0][price_data][product_data][name]",
      `TARVO order ${id}`
    );

    try {
      const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      });
      const data = (await stripeRes.json()) as { url?: string; error?: { message?: string } };
      if (!stripeRes.ok || !data.url) {
        return fail(
          data.error?.message || "Payment could not be started.",
          "مقدرناش نبدأ عملية الدفع. جرب تاني أو اختار طريقة دفع تانية.",
          502
        );
      }
      return NextResponse.json({ ok: true, orderId: id, mode, checkoutUrl: data.url, snapshot });
    } catch {
      return fail(
        "Payment provider unreachable.",
        "بوابة الدفع مش متاحة دلوقتي. جرب تاني بعد شوية.",
        502
      );
    }
  }

  // Paymob (cards + mobile wallets): redirect to the Paymob iframe/wallet
  // URL. The order is only marked paid when the signed webhook confirms the
  // amount — same rule as Stripe above.
  if (mode === "paymob" && payment !== "cod" && !duplicate) {
    const method = payment === "wallet" ? "wallet" : "card";
    const pay = await createPaymobPayment(order, method);
    if (!pay.ok) {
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
  if ((mode === "demo" || payment === "cod") && !duplicate) {
    const result = await sendOrderEmails(order);
    emailed = result.customer;
    if (result.customer || result.owner) {
      await updateOrder(id, { emails: result }).catch((error) =>
        console.error("[checkout] could not record email status", error)
      );
    }
  }

  // Demo mode — no charge is made. Card data never reaches this endpoint.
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
