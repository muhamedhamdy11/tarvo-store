import { isAdmin } from "@/lib/orders/auth";
import { listOrders } from "@/lib/orders/store";
import { getCatalogProducts } from "@/lib/catalog/store";
import { variantSku } from "@/lib/sku";

export const runtime = "nodejs";

function cell(value: unknown) {
  let text = value === null || value === undefined ? "" : String(value);
  // Formula-injection guard: a customer name/address/note starting with
  // =, +, -, @ or | must never execute as a formula when opened in Excel.
  if (/^\s*[=+\-@|%]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET() {
  if (!(await isAdmin())) {
    return new Response("Unauthorized", { status: 401 });
  }

  const orders = await listOrders(5000);
  const catalog = await getCatalogProducts().catch(() => []);
  const skuById = new Map(catalog.map((p) => [p.id, p]));
  const header = [
    "Order",
    "Placed (UTC)",
    "Status",
    "Payment status",
    "Payment",
    "Delivery",
    "Customer",
    "Email",
    "Phone",
    "Address",
    "City",
    "Governorate",
    "Postal",
    "Items",
    "SKUs",
    "Pieces",
    "Subtotal",
    "Discount",
    "Shipping",
    "COD fee",
    "Total",
    "Promo",
    "Note",
  ];

  const rows = orders.map((order) => {
    const items = order.items
      .map(
        (item) =>
          `${item.name.en} / ${item.name.ar} — ${item.size} / ${item.color.en} ×${item.qty}`
      )
      .join(" | ");
    return [
      order.id,
      order.createdAt,
      order.status,
      order.paymentStatus,
      order.payment,
      order.delivery,
      `${order.customer.first} ${order.customer.last}`,
      order.customer.email,
      order.customer.phone,
      order.customer.address,
      order.customer.city,
      order.customer.governorate,
      order.customer.postal,
      items,
      order.items
        .map((item) => {
          const p = skuById.get(item.id);
          return p ? variantSku(p, item.color.en, item.size) : item.id;
        })
        .join(" | "),
      order.items.reduce((n, item) => n + item.qty, 0),
      order.subtotal,
      order.discount,
      order.deliveryFee,
      order.codFee,
      order.total,
      order.promo,
      order.note,
    ];
  });

  const csv =
    "\uFEFF" +
    [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") +
    "\r\n";

  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tarvo-orders-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
