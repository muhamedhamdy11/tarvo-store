export type HandoffOrder = {
  id: string;
  customer: {
    first: string;
    last: string;
    phone: string;
    address: string;
    city: string;
    governorate: string;
  };
  items: Array<{ name: { en: string; ar: string }; size: string; qty: number }>;
  payment: string;
  total: number;
  note: string;
  shipment?: { carrier?: string; trackingNumber?: string; cost?: number };
  createdAt?: string;
};

/** Rows for the courier handoff sheet (Excel). */
export function buildHandoffRows(orders: HandoffOrder[], lang: "ar" | "en") {
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const itemsText = (o: HandoffOrder) =>
    o.items
      .map((i) => `${ar ? i.name.ar : i.name.en} ×${i.qty} (${i.size})`)
      .join(ar ? "، " : ", ");
  const rows: Array<Array<string | number>> = [
    [
      L("رقم الطلب", "Order"),
      L("العميل", "Customer"),
      L("الموبايل", "Phone"),
      L("المحافظة", "Governorate"),
      L("المدينة والعنوان", "City & address"),
      L("القطع", "Items"),
      L("الدفع", "Payment"),
      L("المبلغ المطلوب تحصيله (ج.م)", "Collect amount (EGP)"),
      L("الإجمالي (ج.م)", "Total (EGP)"),
      L("شركة الشحن", "Courier"),
      L("رقم التتبع", "Tracking number"),
      L("ملاحظات العميل", "Customer note"),
    ],
    ...orders.map((o) => [
      o.id,
      `${o.customer.first} ${o.customer.last}`.trim(),
      o.customer.phone,
      o.customer.governorate,
      `${o.customer.city} — ${o.customer.address}`,
      itemsText(o),
      o.payment === "cod" ? L("عند الاستلام", "COD") : o.payment,
      o.payment === "cod" ? o.total : 0,
      o.total,
      o.shipment?.carrier ?? "",
      o.shipment?.trackingNumber ?? "",
      o.note ?? "",
    ]),
  ];
  return rows;
}

/** Plain-text handoff sheet for WhatsApp / copy-paste. */
export function whatsappHandoffText(orders: HandoffOrder[], lang: "ar" | "en") {
  const ar = lang === "ar";
  const lines: string[] = [
    ar ? "كشف تسليم طلبات — TARVO" : "TARVO — Shipment handoff sheet",
    ar
      ? `عدد الطلبات: ${orders.length}`
      : `Orders: ${orders.length}`,
    "",
  ];
  orders.forEach((o, i) => {
    const name = `${o.customer.first} ${o.customer.last}`.trim();
    lines.push(
      `${i + 1}. ${o.id} — ${name} — ${o.customer.phone}`,
      `   ${o.customer.governorate} · ${o.customer.city} — ${o.customer.address}`,
      `   ${o.items
        .map((it) => `${ar ? it.name.ar : it.name.en} ×${it.qty} (${it.size})`)
        .join(ar ? "، " : ", ")}`,
      `   ${ar ? "التحصيل" : "Collect"}: ${o.payment === "cod" ? `${o.total} ${ar ? "ج.م" : "EGP"}` : ar ? "مدفوع" : "Paid"}`
    );
  });
  return lines.join("\n");
}
