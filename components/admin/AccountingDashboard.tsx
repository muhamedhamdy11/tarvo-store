"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type {
  AccountingState,
  Purchase,
  Supplier,
  TreasuryEntry,
} from "@/lib/accounting/store";
import { formatEGP, cx } from "@/lib/format";
import { AdminLogout } from "./AdminLogout";
import { NotificationsBell } from "./NotificationsBell";
import { downloadAccountingExcel } from "@/lib/accounting/excel";

const C = {
  ar: {
    studio: "الاستوديو — الحسابات",
    title: "الحسابات",
    subtitle: "الموردون والمشتريات والخزنة والعملاء والأرباح في مكان واحد. الأرباح محسوبة من أسعار الكتالوج الحالية وتكلفة كل منتج.",
    catalog: "الكتالوج",
    orders: "الأوردرات",
    store: "المتجر",
    signOut: "تسجيل الخروج",
    tabOverview: "نظرة عامة",
    tabSuppliers: "الموردون",
    tabPurchases: "المشتريات",
    tabTreasury: "الخزنة",
    tabCustomers: "العملاء",
    loading: "جارٍ تحميل المحاسبة…",
    loadError: "تعذّر تحميل بيانات المحاسبة.",
    saveError: "تعذّر الحفظ. تأكد من إنشاء جدول accounting في Supabase (شغّل supabase/schema.sql المحدث) ثم حاول مرة أخرى.",
    saved: "تم الحفظ.",
    monthLabel: "الشهر",
    allMonths: "كل الشهور",
    alertsTitle: "تنبيهات",
    recTitle: "مصروفات متكررة",
    recAdd: "إضافة مصروف متكرر",
    recLabel: "البند",
    recDay: "يوم الاستحقاق (‎1–28‎)",
    active: "نشط",
    inactive: "متوقف",
    linkedProduct: "ربط بمنتج (اختياري)",
    noProduct: "بدون ربط",
    dlExcel: "تنزيل Excel",
    saving: "جارٍ الحفظ…",
    add: "إضافة",
    edit: "تعديل",
    del: "حذف",
    save: "حفظ",
    cancel: "إلغاء",
    name: "الاسم",
    phone: "الهاتف",
    email: "البريد الإلكتروني",
    notes: "ملاحظات",
    opening: "رصيد افتتاحي مستحق للمورد (ج.م)",
    supplier: "المورد",
    date: "التاريخ",
    desc: "الصنف / الوصف",
    qty: "الكمية",
    unitCost: "سعر الوحدة (ج.م)",
    addLine: "إضافة صنف",
    shipCost: "تكلفة شحن الشراء (ج.م)",
    paid: "المدفوع للمورد (ج.م)",
    total: "الإجمالي",
    remaining: "المتبقي للمورد",
    account: "الحساب",
    directionIn: "وارد",
    directionOut: "منصرف",
    category: "البند",
    amount: "المبلغ (ج.م)",
    addAccount: "إضافة حساب",
    accountName: "اسم الحساب",
    openingCash: "الرصيد الافتتاحي (ج.م)",
    revenue: "إيرادات المبيعات",
    cogs: "تكلفة البضاعة المباعة",
    shipCharged: "الشحن المحصّل من العملاء",
    profit: "الربح التقديري",
    margin: "هامش الربح",
    treasuryTotal: "إجمالي الخزنة والحسابات",
    payablesTotal: "مستحقات الموردين",
    ordersCount: "أوردرات محسوبة",
    demoExcluded: "أوردرات تجريبية مستبعدة من الربح",
    profitNote: "الربح = (المجموع بعد الخصم) − تكلفة البضاعة − تكلفة الشحن الفعلية لشركة الشحن (المدخلة لكل أوردر؛ ولو مش مدخلة بيتستخدم الشحن المحصّل تقديريًا). رسوم التحصيل عند الاستلام ممرّرة لشركة الشحن. الأوردرات الملغاة والتجريبية مستبعدة.",
    courierCost: "تكلفة الشحن لشركات الشحن",
    codFees: "رسوم التحصيل عند الاستلام (ممرّرة)",
    complaints: "شكاوى ورسائل العملاء",
    exchanges: "طلبات الاستبدال",
    returns: "طلبات الإرجاع",
    cancelledOrders: "أوردرات ملغاة",
    deliveredOrders: "أوردرات تم تسليمها",
    collectedCash: "كاش اتحصّل واتضاف للخزنة",
    treasuryOut: "مصروفات خارجة من الخزنة",
    purchasesMonth: "مشتريات الفترة",
    monthlyOps: "تشغيل الشهر",
    monthlyNote: "الشكاوى والاستبدالات والإرجاعات من سجل الإشعارات (آخر 200 إشعار). اختار شهر من فوق عشان تشوف تقريره لوحده.",
    missingCost: "منتجات بلا سعر تكلفة (الربح بتاعها ناقص) — املأ «سعر التكلفة» من الكتالوج:",
    perProduct: "الربح حسب المنتج",
    byColor: "المبيعات حسب اللون",
    colorCol: "اللون",
    product: "المنتج",
    soldQty: "المباع",
    prodRevenue: "الإيرادات",
    costKnown: "التكلفة معلومة",
    costMissing: "التكلفة غير مدخلة",
    customersEmpty: "لا يوجد عملاء بعد — بيظهروا تلقائيًا من الأوردرات.",
    ordersT: "أوردرات",
    spent: "إجمالي المشتريات",
    lastOrder: "آخر طلب",
    governorate: "المحافظة",
    whatsapp: "واتساب",
    catSales: "مبيعات",
    catPurchases: "مشتريات",
    catShipping: "شحن",
    catMarketing: "تسويق وإعلانات",
    catSalaries: "رواتب",
    catRent: "إيجار",
    catOther: "أخرى",
    confirmDel: "حذف نهائي؟",
    yes: "نعم",
    no: "لا",
  },
  en: {
    studio: "Studio — Accounting",
    title: "Accounting",
    subtitle: "Suppliers, purchases, treasury, customers and profit in one place. Profit is calculated from current catalog prices and each product's cost.",
    catalog: "Catalog",
    orders: "Orders",
    store: "Store",
    signOut: "Sign out",
    tabOverview: "Overview",
    tabSuppliers: "Suppliers",
    tabPurchases: "Purchases",
    tabTreasury: "Treasury",
    tabCustomers: "Customers",
    loading: "Loading accounting…",
    loadError: "Could not load accounting data.",
    saveError: "Could not save. Make sure the accounting table exists in Supabase (run the updated supabase/schema.sql), then try again.",
    saved: "Saved.",
    monthLabel: "Month",
    allMonths: "All months",
    alertsTitle: "Alerts",
    recTitle: "Recurring expenses",
    recAdd: "Add recurring expense",
    recLabel: "Label",
    recDay: "Due day (1–28)",
    active: "Active",
    inactive: "Paused",
    linkedProduct: "Link to product (optional)",
    noProduct: "Unlinked",
    dlExcel: "Download Excel",
    saving: "Saving…",
    add: "Add",
    edit: "Edit",
    del: "Delete",
    save: "Save",
    cancel: "Cancel",
    name: "Name",
    phone: "Phone",
    email: "Email",
    notes: "Notes",
    opening: "Opening payable owed to supplier (EGP)",
    supplier: "Supplier",
    date: "Date",
    desc: "Item / description",
    qty: "Qty",
    unitCost: "Unit cost (EGP)",
    addLine: "Add line",
    shipCost: "Purchase shipping cost (EGP)",
    paid: "Paid to supplier (EGP)",
    total: "Total",
    remaining: "Remaining payable",
    account: "Account",
    directionIn: "In",
    directionOut: "Out",
    category: "Category",
    amount: "Amount (EGP)",
    addAccount: "Add account",
    accountName: "Account name",
    openingCash: "Opening balance (EGP)",
    revenue: "Sales revenue",
    cogs: "Cost of goods sold",
    shipCharged: "Shipping charged to customers",
    profit: "Estimated profit",
    margin: "Margin",
    treasuryTotal: "Total treasury & accounts",
    payablesTotal: "Supplier payables",
    ordersCount: "Orders counted",
    demoExcluded: "Demo orders excluded from profit",
    profitNote: "Profit = (subtotal after discount) − cost of goods − actual courier shipping cost (entered per order; falls back to shipping charged as an estimate). Cash-on-delivery fees pass through to the courier. Cancelled and demo orders are excluded.",
    courierCost: "Courier shipping costs",
    codFees: "COD fees (pass-through)",
    complaints: "Customer complaints & messages",
    exchanges: "Exchange requests",
    returns: "Return requests",
    cancelledOrders: "Cancelled orders",
    deliveredOrders: "Delivered orders",
    collectedCash: "Cash collected to treasury",
    treasuryOut: "Treasury money out",
    purchasesMonth: "Purchases in period",
    monthlyOps: "Period operations",
    monthlyNote: "Complaints, exchanges and returns come from the notifications feed (latest 200). Pick a month above for its standalone report.",
    missingCost: "Products without a cost price (their profit is incomplete) — fill in «Cost price» from the catalog:",
    perProduct: "Profit by product",
    byColor: "Sales by colour",
    colorCol: "Colour",
    product: "Product",
    soldQty: "Sold",
    prodRevenue: "Revenue",
    costKnown: "Cost known",
    costMissing: "Cost missing",
    customersEmpty: "No customers yet — they appear automatically from orders.",
    ordersT: "Orders",
    spent: "Total spent",
    lastOrder: "Last order",
    governorate: "Governorate",
    whatsapp: "WhatsApp",
    catSales: "Sales",
    catPurchases: "Purchases",
    catShipping: "Shipping",
    catMarketing: "Marketing",
    catSalaries: "Salaries",
    catRent: "Rent",
    catOther: "Other",
    confirmDel: "Delete permanently?",
    yes: "Yes",
    no: "No",
  },
} as const;

type Lang = keyof typeof C;

type Report = {
  customers: Array<{
    name: string; phone: string; email: string; governorate: string;
    ordersCount: number; totalSpent: number; lastOrderAt: string;
  }>;
  profit: {
    revenue: number; cogs: number; shippingCharged: number; shippingCost: number;
    codFees: number; estProfit: number;
    marginPct: number; ordersCount: number; excludedDemoCount: number;
    missingCost: Array<{ id: string; name: { en: string; ar: string } }>;
  };
  monthly?: {
    ordersTotal: number; cancelledCount: number; cancelledValue: number;
    deliveredCount: number; demoCount: number; complaints: number; exchanges: number;
    returns: number;
    collectionsCount: number; collectionsTotal: number; treasuryOut: number;
    purchasesTotal: number; codFees: number;
  } | null;
  perProduct: Array<{
    id: string; name: { en: string; ar: string }; qty: number;
    revenue: number; cogs: number; profit: number; costKnown: boolean;
  }>;
  salesByColor?: Array<{ color: { en: string; ar: string }; qty: number; revenue: number }>;
  payables: Array<{ supplierId: string; name: string; payable: number }>;
  balances: Array<{ accountId: string; name: string; balance: number }>;
};

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}
function today() {
  return new Date().toISOString().slice(0, 10);
}
function purchaseTotal(p: Purchase) {
  return Math.round((p.lines.reduce((n, l) => n + l.qty * l.unitCost, 0) + (p.shippingCost || 0)) * 100) / 100;
}

export function AccountingDashboard({ initialLang }: { initialLang: Lang }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const c = C[lang];
  const [state, setState] = useState<AccountingState | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [tab, setTab] = useState<"overview" | "suppliers" | "purchases" | "treasury" | "customers">("overview");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [month, setMonth] = useState("");
  const [catalogProducts, setCatalogProducts] = useState<
    Array<{ id: string; name: { en: string; ar: string }; price: number; costPrice?: number }>
  >([]);
  const [recDraft, setRecDraft] = useState<{
    label: string; amount: number; accountId: string; category: string; dayOfMonth: number; active: boolean;
  } | null>(null);

  const [supDraft, setSupDraft] = useState<Supplier | null>(null);
  const [purDraft, setPurDraft] = useState<Purchase | null>(null);
  const [accDraft, setAccDraft] = useState<{ name: string; openingBalance: number } | null>(null);
  const [entDraft, setEntDraft] = useState<TreasuryEntry | null>(null);

  const load = async (monthParam = "") => {
    try {
      const res = await fetch(monthParam ? `/api/admin/accounting?month=${monthParam}` : "/api/admin/accounting");
      const data = (await res.json()) as {
        ok?: boolean;
        state?: AccountingState;
        catalogProducts?: Array<{ id: string; name: { en: string; ar: string }; price: number; costPrice?: number }>;
      } & Report;
      if (!res.ok || !data.ok || !data.state) throw new Error("load failed");
      setState(data.state);
      setCatalogProducts(data.catalogProducts ?? []);
      setReport({
        customers: data.customers ?? [],
        profit: data.profit,
        monthly: data.monthly ?? null,
        perProduct: data.perProduct ?? [],
        salesByColor: data.salesByColor ?? [],
        payables: data.payables ?? [],
        balances: data.balances ?? [],
      });
    } catch {
      setError(c.loadError);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persist = async (next: AccountingState) => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/admin/accounting", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const data = (await res.json()) as { ok?: boolean };
      if (!res.ok || !data.ok) throw new Error("save failed");
      setState(next);
      setSupDraft(null);
      setPurDraft(null);
      setAccDraft(null);
      setEntDraft(null);
      setConfirmDel(null);
      setSaved(true);
      await load();
    } catch {
      setError(c.saveError);
    } finally {
      setSaving(false);
    }
  };

  const egp = (n: number) => formatEGP(n, lang);
  const bi = (b: { en: string; ar: string }) => (lang === "ar" ? b.ar : b.en);
  const treasuryTotal = (report?.balances ?? []).reduce((n, b) => n + b.balance, 0);
  const payablesTotal = (report?.payables ?? []).reduce((n, p) => n + p.payable, 0);

  const tabs = [
    { key: "overview" as const, label: c.tabOverview },
    { key: "suppliers" as const, label: c.tabSuppliers },
    { key: "purchases" as const, label: c.tabPurchases },
    { key: "treasury" as const, label: c.tabTreasury },
    { key: "customers" as const, label: c.tabCustomers },
  ];

  const inputCls = "field";
  const smallBtn =
    "rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-bone/10 pb-6">
        <div>
          <p className="eyebrow">
            <span className="dot-live" />
            {c.studio}
          </p>
          <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)]">{c.title}</h1>
          <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-bone/70">{c.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex overflow-hidden rounded-full border border-bone/20 text-[10px] tracking-[0.12em] uppercase">
            {(["ar", "en"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={cx("px-4 py-2 transition", lang === l ? "bg-bone text-ink" : "text-bone/60 hover:text-bone")}
              >
                {l === "ar" ? "عربي" : "EN"}
              </button>
            ))}
          </div>
          <Link href="/admin/catalog" className={`${smallBtn} inline-block`}>{c.catalog}</Link>
          <Link href="/admin/orders" className={`${smallBtn} inline-block`}>{c.orders}</Link>
          <Link href="/" className={`${smallBtn} inline-block`}>{c.store}</Link>
          <button
            type="button"
            disabled={!state || !report}
            onClick={() => state && report && downloadAccountingExcel(state, report, lang)}
            className="btn btn-bone"
          >
            <span>{c.dlExcel}</span>
          </button>
          <NotificationsBell lang={lang} />
          <AdminLogout label={c.signOut} />
        </div>
      </div>

      {saved && (
        <p className="mt-5 rounded-[3px] border border-sand/40 bg-sand/10 px-4 py-3 text-[11.5px] text-sand">{c.saved}</p>
      )}
      {error && (
        <p className="mt-5 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] text-[#e0a08c]">{error}</p>
      )}

      {!state && !error && <p className="mt-10 text-[12px] text-bone/65">{c.loading}</p>}

      {state && (
        <>
          <div className="mt-8 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                aria-pressed={tab === t.key}
                className={cx(
                  "rounded-full border px-5 py-2.5 text-[10.5px] tracking-[0.12em] uppercase transition",
                  tab === t.key
                    ? "border-bone bg-bone text-ink"
                    : "border-bone/20 text-bone/60 hover:border-bone hover:text-bone"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "overview" && report && (
            <div className="mt-8">
              <div className="mb-6 flex flex-wrap items-end gap-3">
                <label className="block">
                  <span className="field-label">{c.monthLabel}</span>
                  <input
                    type="month"
                    className="field w-44"
                    dir="ltr"
                    value={month}
                    onChange={(e) => {
                      const v = e.target.value;
                      setMonth(v);
                      void load(v);
                    }}
                  />
                </label>
                {month && (
                  <button
                    type="button"
                    onClick={() => {
                      setMonth("");
                      void load("");
                    }}
                    className={smallBtn}
                  >
                    {c.allMonths}
                  </button>
                )}
              </div>
              {(report.payables.some((p) => p.payable > 0) || report.balances.some((b) => b.balance < 0)) && (
                <div className="mb-6 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] leading-relaxed text-[#e0a08c]">
                  <p className="font-medium">{c.alertsTitle}</p>
                  {report.payables
                    .filter((p) => p.payable > 0)
                    .map((p) => (
                      <p key={p.supplierId} className="mt-1">
                        {p.name}: {egp(p.payable)}
                      </p>
                    ))}
                  {report.balances
                    .filter((b) => b.balance < 0)
                    .map((b) => (
                      <p key={b.accountId} className="mt-1">
                        {b.name}: {egp(b.balance)}
                      </p>
                    ))}
                </div>
              )}
              {report.monthly &&
                (report.monthly.complaints > 0 ||
                  report.monthly.exchanges > 0 ||
                  report.monthly.returns > 0 ||
                  report.monthly.cancelledCount > 0) && (
                  <div className="mb-6 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] text-[#e0a08c]">
                    {c.complaints}: {report.monthly.complaints} · {c.exchanges}:{" "}
                    {report.monthly.exchanges} · {c.returns}: {report.monthly.returns} ·{" "}
                    {c.cancelledOrders}: {report.monthly.cancelledCount} (
                    {egp(report.monthly.cancelledValue)})
                  </div>
                )}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: c.revenue, value: egp(report.profit.revenue) },
                  { label: c.cogs, value: egp(report.profit.cogs) },
                  { label: c.shipCharged, value: egp(report.profit.shippingCharged) },
                  { label: c.courierCost, value: egp(report.profit.shippingCost) },
                  { label: c.codFees, value: egp(report.profit.codFees) },
                  { label: `${c.profit} (${c.margin} ${report.profit.marginPct}%)`, value: egp(report.profit.estProfit) },
                  { label: c.treasuryTotal, value: egp(treasuryTotal) },
                  { label: c.payablesTotal, value: egp(payablesTotal) },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5">
                    <p className="text-[10px] tracking-[0.16em] text-bone/65 uppercase">{kpi.label}</p>
                    <p className="num mt-2 text-[22px] tabular-nums">{kpi.value}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-bone/65">
                {c.ordersCount}: {report.profit.ordersCount} · {c.demoExcluded}: {report.profit.excludedDemoCount}
              </p>
              <p className="mt-2 max-w-3xl text-[11px] leading-relaxed text-bone/60">{c.profitNote}</p>
              {report.monthly && (
                <div className="mt-8">
                  <h3 className="display text-[20px]">{c.monthlyOps}</h3>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: c.complaints, value: String(report.monthly.complaints) },
                      { label: c.exchanges, value: String(report.monthly.exchanges) },
                      { label: c.returns, value: String(report.monthly.returns) },
                      {
                        label: `${c.cancelledOrders} (${egp(report.monthly.cancelledValue)})`,
                        value: String(report.monthly.cancelledCount),
                      },
                      { label: c.deliveredOrders, value: String(report.monthly.deliveredCount) },
                      { label: c.collectedCash, value: egp(report.monthly.collectionsTotal) },
                      { label: c.treasuryOut, value: egp(report.monthly.treasuryOut) },
                      { label: c.purchasesMonth, value: egp(report.monthly.purchasesTotal) },
                      {
                        label: `${c.ordersCount} · ${c.demoExcluded}`,
                        value: `${report.monthly.ordersTotal} · ${report.monthly.demoCount}`,
                      },
                    ].map((kpi) => (
                      <div key={kpi.label} className="rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4">
                        <p className="text-[10px] tracking-[0.14em] text-bone/65 uppercase">{kpi.label}</p>
                        <p className="num mt-1.5 text-[17px] tabular-nums">{kpi.value}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] text-bone/60">{c.monthlyNote}</p>
                </div>
              )}
              {report.profit.missingCost.length > 0 && (
                <p className="mt-3 max-w-3xl rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] text-[#e0a08c]">
                  {c.missingCost}{" "}
                  {report.profit.missingCost.map((m) => bi(m.name)).join("، ")}
                </p>
              )}

              <h3 className="display mt-10 text-[20px]">{c.perProduct}</h3>
              <div className="mt-4 overflow-x-auto rounded-[3px] border border-bone/12">
                <table className="w-full min-w-[640px] text-start text-[12px]">
                  <thead>
                    <tr className="border-b border-bone/10 bg-bone/[0.03] text-bone/70">
                      <th className="px-4 py-3 font-medium">{c.product}</th>
                      <th className="px-4 py-3 font-medium">{c.soldQty}</th>
                      <th className="px-4 py-3 font-medium">{c.prodRevenue}</th>
                      <th className="px-4 py-3 font-medium">{c.cogs}</th>
                      <th className="px-4 py-3 font-medium">{c.profit}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.perProduct.map((p) => (
                      <tr key={p.id} className="border-b border-bone/8">
                        <td className="px-4 py-3">
                          {bi(p.name)}
                          {!p.costKnown && (
                            <span className="ms-2 rounded-full border border-[#b4543e]/50 px-2 py-0.5 text-[9px] text-[#e0a08c]">
                              {c.costMissing}
                            </span>
                          )}
                        </td>
                        <td className="num px-4 py-3 tabular-nums">{p.qty}</td>
                        <td className="num px-4 py-3 tabular-nums">{egp(p.revenue)}</td>
                        <td className="num px-4 py-3 tabular-nums">{egp(p.cogs)}</td>
                        <td className={cx("num px-4 py-3 tabular-nums", p.profit < 0 ? "text-[#e0a08c]" : "text-sand")}>
                          {egp(p.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {report.salesByColor && report.salesByColor.length > 0 && (
                <>
                  <h3 className="display mt-10 text-[20px]">{c.byColor}</h3>
                  <div className="mt-4 overflow-x-auto rounded-[3px] border border-bone/12">
                    <table className="w-full min-w-[480px] text-start text-[12px]">
                      <thead>
                        <tr className="border-b border-bone/10 bg-bone/[0.03] text-bone/70">
                          <th className="px-4 py-3 font-medium">{c.colorCol}</th>
                          <th className="px-4 py-3 font-medium">{c.soldQty}</th>
                          <th className="px-4 py-3 font-medium">{c.prodRevenue}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.salesByColor.map((r) => (
                          <tr key={r.color.en || r.color.ar} className="border-b border-bone/8">
                            <td className="px-4 py-3">{bi(r.color)}</td>
                            <td className="num px-4 py-3 tabular-nums">{r.qty}</td>
                            <td className="num px-4 py-3 tabular-nums">{egp(r.revenue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === "suppliers" && (
            <div className="mt-8">
              {!supDraft ? (
                <button
                  type="button"
                  className="btn btn-bone"
                  onClick={() =>
                    setSupDraft({ id: uid("sup"), name: "", phone: "", email: "", notes: "", openingBalance: 0 })
                  }
                >
                  <span>+ {c.add} — {c.tabSuppliers}</span>
                </button>
              ) : (
                <form
                  className="mt-2 grid gap-4 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const exists = state.suppliers.some((s) => s.id === supDraft.id);
                    void persist({
                      ...state,
                      suppliers: exists
                        ? state.suppliers.map((s) => (s.id === supDraft.id ? supDraft : s))
                        : [...state.suppliers, supDraft],
                    });
                  }}
                >
                  <label className="block">
                    <span className="field-label">{c.name}</span>
                    <input className={inputCls} value={supDraft.name} required onChange={(e) => setSupDraft({ ...supDraft, name: e.target.value })} />
                  </label>
                  <label className="block">
                    <span className="field-label">{c.phone}</span>
                    <input className={inputCls} value={supDraft.phone ?? ""} onChange={(e) => setSupDraft({ ...supDraft, phone: e.target.value })} dir="ltr" />
                  </label>
                  <label className="block">
                    <span className="field-label">{c.email}</span>
                    <input className={inputCls} value={supDraft.email ?? ""} onChange={(e) => setSupDraft({ ...supDraft, email: e.target.value })} dir="ltr" />
                  </label>
                  <label className="block">
                    <span className="field-label">{c.opening}</span>
                    <input className={inputCls} type="number" min={0} step="0.01" value={supDraft.openingBalance} onChange={(e) => setSupDraft({ ...supDraft, openingBalance: Number(e.target.value) || 0 })} />
                  </label>
                  <label className="block md:col-span-2">
                    <span className="field-label">{c.notes}</span>
                    <input className={inputCls} value={supDraft.notes ?? ""} onChange={(e) => setSupDraft({ ...supDraft, notes: e.target.value })} />
                  </label>
                  <div className="flex gap-3 md:col-span-2">
                    <button type="submit" disabled={saving} className="btn btn-bone"><span>{saving ? c.saving : c.save}</span></button>
                    <button type="button" onClick={() => setSupDraft(null)} className={smallBtn}>{c.cancel}</button>
                  </div>
                </form>
              )}

              <div className="mt-6 grid gap-4">
                {state.suppliers.map((s) => {
                  const pay = report?.payables.find((p) => p.supplierId === s.id);
                  return (
                    <div key={s.id} className="flex flex-wrap items-center gap-4 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4">
                      <div className="min-w-0 flex-1">
                        <p className="display text-[17px] leading-tight">{s.name}</p>
                        <p className="mt-0.5 text-[11px] text-bone/65" dir="ltr">
                          {[s.phone, s.email].filter(Boolean).join(" · ")}
                        </p>
                        <p className="num mt-1 text-[12px] tabular-nums text-bone/70">
                          {c.remaining}: {egp(pay?.payable ?? s.openingBalance)}
                        </p>
                      </div>
                      {confirmDel === s.id ? (
                        <div className="flex items-center gap-2 text-[11px] text-bone/60">
                          <span>{c.confirmDel}</span>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void persist({
                                ...state,
                                suppliers: state.suppliers.filter((x) => x.id !== s.id),
                              })
                            }
                            className="rounded-full border border-[#b4543e]/60 px-3.5 py-1.5 text-[10px] tracking-[0.12em] text-[#e0a08c] uppercase"
                          >
                            {c.yes}
                          </button>
                          <button type="button" onClick={() => setConfirmDel(null)} className={smallBtn}>{c.no}</button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button type="button" onClick={() => setSupDraft({ ...s })} className="btn btn-outline !px-5 !py-2.5"><span>{c.edit}</span></button>
                          <button type="button" onClick={() => setConfirmDel(s.id)} className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]">{c.del}</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "purchases" && (
            <div className="mt-8">
              {!purDraft ? (
                <button
                  type="button"
                  className="btn btn-bone"
                  onClick={() =>
                    setPurDraft({
                      id: uid("pur"),
                      supplierId: state.suppliers[0]?.id ?? "",
                      date: today(),
                      lines: [{ desc: "", qty: 1, unitCost: 0 }],
                      shippingCost: 0,
                      paidAmount: 0,
                      notes: "",
                    })
                  }
                >
                  <span>+ {c.add} — {c.tabPurchases}</span>
                </button>
              ) : (
                <form
                  className="mt-2 grid gap-4 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const exists = state.purchases.some((p) => p.id === purDraft.id);
                    void persist({
                      ...state,
                      purchases: exists
                        ? state.purchases.map((p) => (p.id === purDraft.id ? purDraft : p))
                        : [purDraft, ...state.purchases],
                    });
                  }}
                >
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="block">
                      <span className="field-label">{c.supplier}</span>
                      <select className={inputCls} value={purDraft.supplierId} required onChange={(e) => setPurDraft({ ...purDraft, supplierId: e.target.value })}>
                        <option value="" className="bg-ink">—</option>
                        {state.suppliers.map((s) => (
                          <option key={s.id} value={s.id} className="bg-ink">{s.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="field-label">{c.date}</span>
                      <input className={inputCls} type="date" value={purDraft.date} onChange={(e) => setPurDraft({ ...purDraft, date: e.target.value })} />
                    </label>
                  </div>
                  <div className="grid gap-3">
                    {purDraft.lines.map((line, i) => (
                      <div key={i} className="flex flex-wrap items-end gap-3">
                        <label className="block w-48">
                          <span className="field-label">{c.linkedProduct}</span>
                          <select
                            className={inputCls}
                            value={line.productId ?? ""}
                            onChange={(e) => {
                              const pid = e.target.value;
                              const prod = catalogProducts.find((x) => x.id === pid);
                              setPurDraft({
                                ...purDraft,
                                lines: purDraft.lines.map((l, li) =>
                                  li === i
                                    ? { ...l, productId: pid || undefined, desc: prod ? bi(prod.name) : l.desc }
                                    : l
                                ),
                              });
                            }}
                          >
                            <option value="" className="bg-ink">{c.noProduct}</option>
                            {catalogProducts.map((pr) => (
                              <option key={pr.id} value={pr.id} className="bg-ink">
                                {bi(pr.name)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block flex-1">
                          <span className="field-label">{c.desc}</span>
                          <input className={inputCls} value={line.desc} onChange={(e) => setPurDraft({ ...purDraft, lines: purDraft.lines.map((l, li) => (li === i ? { ...l, desc: e.target.value } : l)) })} />
                        </label>
                        <label className="block w-24">
                          <span className="field-label">{c.qty}</span>
                          <input className={inputCls} type="number" min={0} step={1} value={line.qty} onChange={(e) => setPurDraft({ ...purDraft, lines: purDraft.lines.map((l, li) => (li === i ? { ...l, qty: Number(e.target.value) || 0 } : l)) })} />
                        </label>
                        <label className="block w-36">
                          <span className="field-label">{c.unitCost}</span>
                          <input className={inputCls} type="number" min={0} step="0.01" value={line.unitCost} onChange={(e) => setPurDraft({ ...purDraft, lines: purDraft.lines.map((l, li) => (li === i ? { ...l, unitCost: Number(e.target.value) || 0 } : l)) })} />
                        </label>
                        <button
                          type="button"
                          disabled={purDraft.lines.length <= 1}
                          onClick={() => setPurDraft({ ...purDraft, lines: purDraft.lines.filter((_, li) => li !== i) })}
                          className="rounded-full border border-bone/20 px-3.5 py-2.5 text-[10px] text-bone/60 transition hover:border-[#b4543e]/70 hover:text-[#e0a08c] disabled:opacity-30"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPurDraft({ ...purDraft, lines: [...purDraft.lines, { desc: "", qty: 1, unitCost: 0 }] })}
                      className={`${smallBtn} w-fit`}
                    >
                      + {c.addLine}
                    </button>
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    <label className="block">
                      <span className="field-label">{c.shipCost}</span>
                      <input className={inputCls} type="number" min={0} step="0.01" value={purDraft.shippingCost} onChange={(e) => setPurDraft({ ...purDraft, shippingCost: Number(e.target.value) || 0 })} />
                    </label>
                    <label className="block">
                      <span className="field-label">{c.paid}</span>
                      <input className={inputCls} type="number" min={0} step="0.01" value={purDraft.paidAmount} onChange={(e) => setPurDraft({ ...purDraft, paidAmount: Number(e.target.value) || 0 })} />
                    </label>
                    <label className="block">
                      <span className="field-label">{c.notes}</span>
                      <input className={inputCls} value={purDraft.notes ?? ""} onChange={(e) => setPurDraft({ ...purDraft, notes: e.target.value })} />
                    </label>
                  </div>
                  <p className="num text-[13px] tabular-nums text-bone/70">
                    {c.total}: {egp(purchaseTotal(purDraft))}
                  </p>
                  <div className="flex gap-3">
                    <button type="submit" disabled={saving} className="btn btn-bone"><span>{saving ? c.saving : c.save}</span></button>
                    <button type="button" onClick={() => setPurDraft(null)} className={smallBtn}>{c.cancel}</button>
                  </div>
                </form>
              )}

              <div className="mt-6 grid gap-4">
                {[...state.purchases]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((p) => {
                    const total = purchaseTotal(p);
                    const sup = state.suppliers.find((s) => s.id === p.supplierId);
                    return (
                      <div key={p.id} className="flex flex-wrap items-center gap-4 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4">
                        <div className="min-w-0 flex-1">
                          <p className="display text-[16px] leading-tight">{sup?.name ?? "—"}</p>
                          <p className="mt-0.5 text-[11px] text-bone/65">
                            {p.date} · {p.lines.map((l) => `${l.desc} ×${l.qty}`).join("، ")}
                          </p>
                          <p className="num mt-1 text-[12px] tabular-nums text-bone/70">
                            {c.total}: {egp(total)} · {c.paid}: {egp(p.paidAmount)} · {c.remaining}: {egp(Math.max(0, total - p.paidAmount))}
                          </p>
                        </div>
                        {confirmDel === p.id ? (
                          <div className="flex items-center gap-2 text-[11px] text-bone/60">
                            <span>{c.confirmDel}</span>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void persist({ ...state, purchases: state.purchases.filter((x) => x.id !== p.id) })}
                              className="rounded-full border border-[#b4543e]/60 px-3.5 py-1.5 text-[10px] tracking-[0.12em] text-[#e0a08c] uppercase"
                            >
                              {c.yes}
                            </button>
                            <button type="button" onClick={() => setConfirmDel(null)} className={smallBtn}>{c.no}</button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <button type="button" onClick={() => setPurDraft(JSON.parse(JSON.stringify(p)) as Purchase)} className="btn btn-outline !px-5 !py-2.5"><span>{c.edit}</span></button>
                            <button type="button" onClick={() => setConfirmDel(p.id)} className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]">{c.del}</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {tab === "treasury" && (
            <div className="mt-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(report?.balances ?? []).map((b) => (
                  <div key={b.accountId} className="rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5">
                    <p className="text-[10px] tracking-[0.16em] text-bone/65 uppercase">{b.name}</p>
                    <p className="num mt-2 text-[22px] tabular-nums">{egp(b.balance)}</p>
                  </div>
                ))}
              </div>

              {!accDraft ? (
                <button
                  type="button"
                  className={`${smallBtn} mt-6`}
                  onClick={() => setAccDraft({ name: "", openingBalance: 0 })}
                >
                  + {c.addAccount}
                </button>
              ) : (
                <form
                  className="mt-6 flex flex-wrap items-end gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void persist({
                      ...state,
                      accounts: [...state.accounts, { id: uid("acc"), name: accDraft.name, openingBalance: accDraft.openingBalance }],
                    });
                  }}
                >
                  <label className="block w-56">
                    <span className="field-label">{c.accountName}</span>
                    <input className={inputCls} required value={accDraft.name} onChange={(e) => setAccDraft({ ...accDraft, name: e.target.value })} />
                  </label>
                  <label className="block w-44">
                    <span className="field-label">{c.openingCash}</span>
                    <input className={inputCls} type="number" min={0} step="0.01" value={accDraft.openingBalance} onChange={(e) => setAccDraft({ ...accDraft, openingBalance: Number(e.target.value) || 0 })} />
                  </label>
                  <button type="submit" disabled={saving} className="btn btn-bone"><span>{saving ? c.saving : c.save}</span></button>
                  <button type="button" onClick={() => setAccDraft(null)} className={smallBtn}>{c.cancel}</button>
                </form>
              )}

              {!entDraft ? (
                <button
                  type="button"
                  className="btn btn-bone mt-8"
                  onClick={() =>
                    setEntDraft({
                      id: uid("ent"),
                      accountId: state.accounts[0]?.id ?? "",
                      direction: "out",
                      amount: 0,
                      category: c.catPurchases,
                      date: today(),
                      note: "",
                    })
                  }
                >
                  <span>+ {c.add}</span>
                </button>
              ) : (
                <form
                  className="mt-4 grid gap-4 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:grid-cols-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void persist({ ...state, entries: [entDraft, ...state.entries] });
                  }}
                >
                  <label className="block">
                    <span className="field-label">{c.account}</span>
                    <select className={inputCls} value={entDraft.accountId} onChange={(e) => setEntDraft({ ...entDraft, accountId: e.target.value })}>
                      {state.accounts.map((a) => (
                        <option key={a.id} value={a.id} className="bg-ink">{a.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="field-label">{c.directionIn} / {c.directionOut}</span>
                    <select className={inputCls} value={entDraft.direction} onChange={(e) => setEntDraft({ ...entDraft, direction: e.target.value as TreasuryEntry["direction"] })}>
                      <option value="in" className="bg-ink">{c.directionIn}</option>
                      <option value="out" className="bg-ink">{c.directionOut}</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="field-label">{c.category}</span>
                    <select className={inputCls} value={entDraft.category} onChange={(e) => setEntDraft({ ...entDraft, category: e.target.value })}>
                      {[c.catSales, c.catPurchases, c.catShipping, c.catMarketing, c.catSalaries, c.catRent, c.catOther].map((cat) => (
                        <option key={cat} value={cat} className="bg-ink">{cat}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="field-label">{c.amount}</span>
                    <input className={inputCls} type="number" min={0} step="0.01" required value={entDraft.amount || ""} onChange={(e) => setEntDraft({ ...entDraft, amount: Number(e.target.value) || 0 })} />
                  </label>
                  <label className="block">
                    <span className="field-label">{c.date}</span>
                    <input className={inputCls} type="date" value={entDraft.date} onChange={(e) => setEntDraft({ ...entDraft, date: e.target.value })} />
                  </label>
                  <label className="block">
                    <span className="field-label">{c.notes}</span>
                    <input className={inputCls} value={entDraft.note ?? ""} onChange={(e) => setEntDraft({ ...entDraft, note: e.target.value })} />
                  </label>
                  <div className="flex gap-3 md:col-span-3">
                    <button type="submit" disabled={saving} className="btn btn-bone"><span>{saving ? c.saving : c.save}</span></button>
                    <button type="button" onClick={() => setEntDraft(null)} className={smallBtn}>{c.cancel}</button>
                  </div>
                </form>
              )}

              <div className="mt-8 overflow-x-auto rounded-[3px] border border-bone/12">
                <table className="w-full min-w-[680px] text-start text-[12px]">
                  <thead>
                    <tr className="border-b border-bone/10 bg-bone/[0.03] text-bone/70">
                      <th className="px-4 py-3 font-medium">{c.date}</th>
                      <th className="px-4 py-3 font-medium">{c.account}</th>
                      <th className="px-4 py-3 font-medium">{c.category}</th>
                      <th className="px-4 py-3 font-medium">{c.notes}</th>
                      <th className="px-4 py-3 font-medium">{c.amount}</th>
                      <th className="px-4 py-3 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...state.entries]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((e) => (
                        <tr key={e.id} className="border-b border-bone/8">
                          <td className="num px-4 py-3 tabular-nums">{e.date}</td>
                          <td className="px-4 py-3">{state.accounts.find((a) => a.id === e.accountId)?.name ?? "—"}</td>
                          <td className="px-4 py-3">{e.category}</td>
                          <td className="px-4 py-3 text-bone/70">{e.note ?? ""}</td>
                          <td className={cx("num px-4 py-3 tabular-nums", e.direction === "in" ? "text-sand" : "text-[#e0a08c]")}>
                            {e.direction === "in" ? "+" : "−"}{egp(e.amount)}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => void persist({ ...state, entries: state.entries.filter((x) => x.id !== e.id) })}
                              disabled={saving}
                              className="text-bone/65 underline underline-offset-4 transition hover:text-[#e0a08c]"
                            >
                              {c.del}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "treasury" && (
            <div className="mt-10">
              <h3 className="display text-[20px]">{c.recTitle}</h3>
              {!recDraft ? (
                <button
                  type="button"
                  className={`${smallBtn} mt-4`}
                  onClick={() =>
                    setRecDraft({
                      label: "",
                      amount: 0,
                      accountId: state.accounts[0]?.id ?? "",
                      category: c.catRent,
                      dayOfMonth: 1,
                      active: true,
                    })
                  }
                >
                  + {c.recAdd}
                </button>
              ) : (
                <form
                  className="mt-4 grid gap-4 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:grid-cols-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void persist({
                      ...state,
                      recurring: [
                        ...state.recurring,
                        { id: uid("rec"), ...recDraft },
                      ],
                    });
                  }}
                >
                  <label className="block">
                    <span className="field-label">{c.recLabel}</span>
                    <input className={inputCls} required value={recDraft.label} onChange={(e) => setRecDraft({ ...recDraft, label: e.target.value })} />
                  </label>
                  <label className="block">
                    <span className="field-label">{c.amount}</span>
                    <input className={inputCls} type="number" min={0} step="0.01" required value={recDraft.amount || ""} onChange={(e) => setRecDraft({ ...recDraft, amount: Number(e.target.value) || 0 })} />
                  </label>
                  <label className="block">
                    <span className="field-label">{c.account}</span>
                    <select className={inputCls} value={recDraft.accountId} onChange={(e) => setRecDraft({ ...recDraft, accountId: e.target.value })}>
                      {state.accounts.map((a) => (
                        <option key={a.id} value={a.id} className="bg-ink">{a.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="field-label">{c.category}</span>
                    <select className={inputCls} value={recDraft.category} onChange={(e) => setRecDraft({ ...recDraft, category: e.target.value })}>
                      {[c.catSales, c.catPurchases, c.catShipping, c.catMarketing, c.catSalaries, c.catRent, c.catOther].map((cat) => (
                        <option key={cat} value={cat} className="bg-ink">{cat}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="field-label">{c.recDay}</span>
                    <input className={inputCls} type="number" min={1} max={28} value={recDraft.dayOfMonth} onChange={(e) => setRecDraft({ ...recDraft, dayOfMonth: Math.min(28, Math.max(1, Number(e.target.value) || 1)) })} />
                  </label>
                  <label className="flex items-center gap-3 text-[12px] text-bone/70">
                    <input type="checkbox" checked={recDraft.active} onChange={(e) => setRecDraft({ ...recDraft, active: e.target.checked })} className="h-4 w-4 accent-[#c9ad8b]" />
                    {c.active}
                  </label>
                  <div className="flex gap-3 md:col-span-3">
                    <button type="submit" disabled={saving} className="btn btn-bone"><span>{saving ? c.saving : c.save}</span></button>
                    <button type="button" onClick={() => setRecDraft(null)} className={smallBtn}>{c.cancel}</button>
                  </div>
                </form>
              )}

              <div className="mt-6 grid gap-3">
                {state.recurring.map((rec) => (
                  <div key={rec.id} className="flex flex-wrap items-center gap-4 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-bone/80">{rec.label}</p>
                      <p className="num mt-0.5 text-[11.5px] tabular-nums text-bone/70">
                        {egp(rec.amount)} · {state.accounts.find((a) => a.id === rec.accountId)?.name ?? "—"} · {c.recDay}: {rec.dayOfMonth}
                      </p>
                    </div>
                    <span className={cx("rounded-full border px-3 py-1 text-[9px] tracking-[0.12em] uppercase", rec.active ? "border-sand/40 text-sand" : "border-bone/20 text-bone/65")}>
                      {rec.active ? c.active : c.inactive}
                    </span>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void persist({
                          ...state,
                          recurring: state.recurring.map((x) => (x.id === rec.id ? { ...x, active: !x.active } : x)),
                        })
                      }
                      className={smallBtn}
                    >
                      {rec.active ? c.inactive : c.active}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void persist({ ...state, recurring: state.recurring.filter((x) => x.id !== rec.id) })
                      }
                      className="rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]"
                    >
                      {c.del}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "customers" && (
            <div className="mt-8 overflow-x-auto rounded-[3px] border border-bone/12">
              {(report?.customers.length ?? 0) === 0 ? (
                <p className="p-6 text-[12px] text-bone/65">{c.customersEmpty}</p>
              ) : (
                <table className="w-full min-w-[760px] text-start text-[12px]">
                  <thead>
                    <tr className="border-b border-bone/10 bg-bone/[0.03] text-bone/70">
                      <th className="px-4 py-3 font-medium">{c.name}</th>
                      <th className="px-4 py-3 font-medium">{c.phone}</th>
                      <th className="px-4 py-3 font-medium">{c.governorate}</th>
                      <th className="px-4 py-3 font-medium">{c.ordersT}</th>
                      <th className="px-4 py-3 font-medium">{c.spent}</th>
                      <th className="px-4 py-3 font-medium">{c.lastOrder}</th>
                      <th className="px-4 py-3 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report?.customers ?? []).map((cu) => {
                      const digits = cu.phone.replace(/\D/g, "");
                      const wa = digits ? `https://wa.me/${digits.startsWith("20") ? digits : digits.startsWith("0") ? `20${digits.slice(1)}` : digits}` : "";
                      return (
                        <tr key={cu.email} className="border-b border-bone/8">
                          <td className="px-4 py-3">
                            {cu.name}
                            <span className="block text-[10px] text-bone/60" dir="ltr">{cu.email}</span>
                          </td>
                          <td className="num px-4 py-3 tabular-nums" dir="ltr">{cu.phone}</td>
                          <td className="px-4 py-3">{cu.governorate}</td>
                          <td className="num px-4 py-3 tabular-nums">{cu.ordersCount}</td>
                          <td className="num px-4 py-3 tabular-nums">{egp(cu.totalSpent)}</td>
                          <td className="num px-4 py-3 tabular-nums">
                            {cu.lastOrderAt
                              ? new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Cairo" }).format(new Date(cu.lastOrderAt))
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            {wa && (
                              <a href={wa} target="_blank" rel="noreferrer" className="text-sand underline underline-offset-4">
                                {c.whatsapp}
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
