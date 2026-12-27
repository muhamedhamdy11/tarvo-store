import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminLogout } from "@/components/admin/AdminLogout";
import { AdminNav } from "@/components/admin/AdminNav";
import { NotificationsBell } from "@/components/admin/NotificationsBell";
import { BulkHandoff } from "@/components/admin/BulkHandoff";
import { PurgeDemoButton } from "@/components/admin/PurgeDemoButton";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";
import { listOrders } from "@/lib/orders/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio orders",
  robots: { index: false, follow: false },
};

function dateLabel(value: string, lang: AdminLang) {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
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
      <section className="pb-24 pt-8">
        <div className="wrap max-w-2xl">
          <p className="eyebrow">
            <span className="dot-live" />
            {c.studio}
          </p>
          <h1 className="display mt-4 text-[clamp(2rem,5vw,3.2rem)]">
            {c.configTitle}
          </h1>
          <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-bone/70">
            {c.configCopy}
          </p>
          <pre className="mt-6 overflow-x-auto border border-bone/12 bg-[#0b0b0e] p-4 text-[11.5px] text-sand">
            {c.configCode}
          </pre>
          <a
            href="/"
            className="mt-8 inline-block text-[10px] tracking-[0.14em] text-bone/70 uppercase underline underline-offset-4 transition hover:text-bone"
          >
            {c.back}
          </a>
        </div>
      </section>
    );
  }

  if (!(await isAdmin())) {
    return (
      <section className="pb-24 pt-8">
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
    <section className="pb-24 pt-8 md:pt-10">
      <div className="wrap">
        <AdminNav />
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-bone/10 pb-6">
          <div>
            <p className="eyebrow">
              <span className="dot-live" />
              {c.studio}
            </p>
            <h1 className="display mt-3 text-[clamp(2.2rem,5vw,3.6rem)]">
              {c.title}
            </h1>
            <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-bone/70">
              {c.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="num text-[11px] tabular-nums text-bone/65">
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
            <PurgeDemoButton
              lang={lang}
              demoCount={orders.filter((o) => o.mode === "demo").length}
            />
            <NotificationsBell lang={lang} />
            <AdminLogout label={c.signOut} />
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 text-[10.5px] leading-relaxed text-bone/60 md:flex-row md:items-center md:justify-between">
          {process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? (
            <p className="max-w-2xl">{c.storageOk}</p>
          ) : process.env.VERCEL === "1" ? (
            <p className="max-w-md text-[#e0a08c]">{c.serverlessWarning}</p>
          ) : (
            <p className="max-w-2xl">{c.storageNote}</p>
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

        <OrdersTable
          lang={lang}
          orders={orders.map((o) => ({
            id: o.id,
            customer: o.customer,
            createdAt: o.createdAt,
            payment: o.payment,
            total: o.total,
            status: o.status,
            itemsCount: o.items.reduce((n, i) => n + i.qty, 0),
            ...(o.risk ? { risk: { level: o.risk.level, flags: o.risk.flags } } : {}),
            ...(o.returnInfo ? { returnInfo: { reason: o.returnInfo.reason } } : {}),
          }))}
        />
      </div>
    </section>
  );
}
