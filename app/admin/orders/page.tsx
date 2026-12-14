import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminLogout } from "@/components/admin/AdminLogout";
import { NotificationsBell } from "@/components/admin/NotificationsBell";
import { BulkHandoff } from "@/components/admin/BulkHandoff";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";
import { listOrders } from "@/lib/orders/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio orders",
  robots: { index: false, follow: false },
};

function dateLabel(value: string, lang: AdminLang) {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

export default async function AdminOrdersPage() {
  const store = await cookies();
  const lang: AdminLang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";
  const c = ADMIN_COPY[lang];

  if (!adminConfigured()) {
    return (
      <section className="pb-24 pt-[120px]">
        <div className="wrap max-w-2xl">
          <p className="eyebrow">
            <span className="dot-live" />
            {c.studio}
          </p>
          <h1 className="display mt-4 text-[clamp(2rem,5vw,3.2rem)]">
            {c.configTitle}
          </h1>
          <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-bone/50">
            {c.configCopy}
          </p>
          <pre className="mt-6 overflow-x-auto border border-bone/12 bg-[#0b0b0e] p-4 text-[11.5px] text-sand">
            {c.configCode}
          </pre>
          <a
            href="/"
            className="mt-8 inline-block text-[10px] tracking-[0.14em] text-bone/45 uppercase underline underline-offset-4 transition hover:text-bone"
          >
            {c.back}
          </a>
        </div>
      </section>
    );
  }

  if (!(await isAdmin())) {
    return (
      <section className="pb-24 pt-[120px]">
        <div className="wrap">
          <AdminLogin lang={lang} />
        </div>
      </section>
    );
  }

  const orders = await listOrders();
  const pieces = orders.reduce(
    (sum, order) => sum + order.items.reduce((n, item) => n + item.qty, 0),
    0
  );

  return (
    <section className="pb-24 pt-[112px] md:pt-[128px]">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-bone/10 pb-6">
          <div>
            <p className="eyebrow">
              <span className="dot-live" />
              {c.studio}
            </p>
            <h1 className="display mt-3 text-[clamp(2.2rem,5vw,3.6rem)]">
              {c.title}
            </h1>
            <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-bone/45">
              {c.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="num text-[11px] tabular-nums text-bone/40">
              {orders.length} {c.title.toLowerCase()} · {pieces} {c.items.toLowerCase()}
            </span>
            <a
              href="/admin/catalog"
              className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {lang === "ar" ? "الكتالوج" : "Catalog"}
            </a>
            <a
              href="/admin/accounting"
              className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {lang === "ar" ? "الحسابات" : "Accounting"}
            </a>
            <a
              href="/admin/reviews"
              className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {c.reviewsTitle}
            </a>
            <a
              href="/api/admin/orders/export"
              className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {c.exportCsv}
            </a>
            <NotificationsBell lang={lang} />
            <AdminLogout label={c.signOut} />
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 text-[10.5px] leading-relaxed text-bone/35 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl">{c.storageNote}</p>
          {process.env.VERCEL === "1" && !(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) && (
            <p className="max-w-md text-[#e0a08c]">{c.serverlessWarning}</p>
          )}
        </div>

        <BulkHandoff
          lang={lang}
          orders={orders
            .filter((o) => o.status === "packed")
            .map((o) => ({
              id: o.id,
              customer: o.customer,
              items: o.items.map((i) => ({
                name: i.name,
                size: i.size,
                qty: i.qty,
              })),
              payment: o.payment,
              total: o.total,
              note: o.note,
              shipment: o.shipment,
              createdAt: o.createdAt,
            }))}
        />

        {orders.length === 0 ? (
          <div className="mt-14 flex min-h-[240px] flex-col items-center justify-center border border-dashed border-bone/12 px-8 text-center">
            <span className="font-brand text-[30px] text-bone/15">TARVO</span>
            <p className="mt-4 text-[13px] text-bone/55">{c.empty}</p>
            <p className="mt-1 text-[11px] text-bone/30">{c.emptyCopy}</p>
          </div>
        ) : (
          <div className="mt-8 border-t border-bone/12">
            <div className="hidden grid-cols-[120px_1fr_150px_110px_130px_72px] gap-4 border-b border-bone/10 py-3 text-[8.5px] tracking-[0.16em] text-bone/30 uppercase md:grid">
              <span>{c.order}</span>
              <span>{c.customer}</span>
              <span>{c.date}</span>
              <span>{c.payment}</span>
              <span>{c.total}</span>
              <span />
            </div>
            <ul>
              {orders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-bone/10 py-4 transition hover:bg-bone/[0.02] md:grid-cols-[120px_1fr_150px_110px_130px_72px] md:py-3.5"
                  >
                    <span className="num text-[11px] tabular-nums text-sand">
                      {order.id}
                    </span>
                    <span className="min-w-0 md:order-none">
                      <span className="block truncate text-[12.5px] text-bone/80">
                        {order.customer.first} {order.customer.last}
                      </span>
                      <span className="block truncate text-[10px] text-bone/30">
                        {order.customer.governorate} ·{" "}
                        {order.items.reduce((n, item) => n + item.qty, 0)}{" "}
                        {c.items.toLowerCase()}
                      </span>
                    </span>
                    <span className="num hidden text-[10.5px] tabular-nums text-bone/40 md:block">
                      {dateLabel(order.createdAt, lang)}
                    </span>
                    <span className="hidden text-[9px] tracking-[0.1em] text-bone/40 uppercase md:block">
                      {c.paymentLabels[order.payment]}
                    </span>
                    <span className="num text-end text-[12px] tabular-nums text-bone/85 md:text-start">
                      {new Intl.NumberFormat("en-EG").format(order.total)} EGP
                    </span>
                    <span className="text-end md:text-start">
                      <span
                        className={`inline-block rounded-full border px-2 py-1 text-[8px] tracking-[0.1em] uppercase ${
                          order.status === "cancelled"
                            ? "border-bone/15 text-bone/30"
                            : order.status === "delivered" ||
                                order.status === "shipped"
                              ? "border-sand/35 text-sand"
                              : "border-bone/20 text-bone/60"
                        }`}
                      >
                        {c.statusLabels[order.status]}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
