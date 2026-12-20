import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminLogout } from "@/components/admin/AdminLogout";
import { AdminNav } from "@/components/admin/AdminNav";
import { NotificationsBell } from "@/components/admin/NotificationsBell";
import { HealthTile } from "@/components/admin/HealthTile";
import { formatEGP } from "@/lib/format";
import { lowStockEntries } from "@/lib/data";
import { getCatalogState } from "@/lib/catalog/store";
import { listOrders } from "@/lib/orders/store";
import { listAllReviews } from "@/lib/reviews/store";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";
import type { AdminLang } from "@/lib/admin-copy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio home",
  robots: { index: false, follow: false },
};

/** YYYY-MM in Africa/Cairo — the timezone the shop reports in. */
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

function Icon({ kind }: { kind: "box" | "truck" | "chart" | "star" }) {
  const paths: Record<string, React.ReactNode> = {
    box: (
      <>
        <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z" stroke="currentColor" strokeWidth="1.4" />
        <path d="M4 8.5 12 13l8-4.5M12 13v7" stroke="currentColor" strokeWidth="1.4" />
      </>
    ),
    truck: (
      <>
        <path d="M3 7h10v9H3zM13 10h4l3 3v3h-7" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="7" cy="18" r="1.6" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="17" cy="18" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19V5M4 19h16" stroke="currentColor" strokeWidth="1.4" />
        <path d="m7 15 3.5-4 3 2.5L19 7" stroke="currentColor" strokeWidth="1.4" />
      </>
    ),
    star: (
      <path
        d="m12 4 2.4 4.9 5.1.7-3.7 3.6.9 5.1L12 15.9l-4.7 2.4.9-5.1L4.5 9.6l5.1-.7L12 4Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    ),
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
      {paths[kind]}
    </svg>
  );
}

type CardProps = {
  href: string;
  icon: "box" | "truck" | "chart" | "star";
  title: string;
  hint: string;
  stat: string;
  sub: string;
  action: string;
  accent?: boolean;
};

function DashCard({ href, icon, title, hint, stat, sub, action, accent }: CardProps) {
  return (
    <Link
      href={href}
      className={`group flex flex-col rounded-[3px] border p-6 transition md:p-7 ${
        accent
          ? "border-sand/45 bg-sand/[0.06] hover:border-sand hover:bg-sand/[0.1]"
          : "border-bone/12 bg-[#0b0b0e] hover:border-bone/40"
      }`}
    >
      <div className="flex items-center gap-2.5 text-bone/70">
        <Icon kind={icon} />
        <span className="text-[9.5px] tracking-[0.16em] uppercase">{title}</span>
      </div>
      <p className="num mt-5 text-[clamp(1.7rem,4vw,2.5rem)] leading-none tabular-nums text-bone">
        {stat}
      </p>
      <p className="mt-2 text-[11px] text-bone/70">{sub}</p>
      <p className="mt-4 flex-1 text-[12px] leading-relaxed text-bone/55">{hint}</p>
      <span className="mt-5 inline-flex items-center gap-2 text-[9.5px] tracking-[0.14em] text-sand uppercase">
        {action}
        <svg viewBox="0 0 24 24" className="h-3 w-3 transition group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" fill="none">
          <path d="M5 12h14m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </Link>
  );
}

export default async function AdminHomePage() {
  const store = await cookies();
  const lang: AdminLang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";

  if (!adminConfigured()) {
    return (
      <section className="pb-24 pt-[120px]">
        <div className="wrap max-w-2xl">
          <p className="eyebrow">
            <span className="dot-live" />
            {lang === "ar" ? "الاستوديو" : "Studio"}
          </p>
          <h1 className="display mt-4 text-[clamp(2rem,5vw,3.2rem)]">
            {lang === "ar" ? "لوحة التحكم مش مُهيّأة بعد" : "Dashboard not configured yet"}
          </h1>
          <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-bone/70">
            {lang === "ar"
              ? "أضف ADMIN_PASSWORD إلى متغيرات البيئة، وبعدها سجّل الدخول."
              : "Add ADMIN_PASSWORD to your environment variables, then sign in."}
          </p>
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

  const [catalog, orders, reviews] = await Promise.all([
    getCatalogState(),
    listOrders(500),
    listAllReviews(),
  ]);

  const products = catalog.products;
  const liveProducts = products.filter((p) => !p.hidden).length;
  const hiddenProducts = products.length - liveProducts;
  const activePromos = catalog.promos.filter((promo) => promo.active).length;
  const pendingReviews = reviews.filter((review) => !review.approved).length;
  const lowStock = products
    .filter((p) => !p.hidden)
    .flatMap((p) =>
      lowStockEntries(p).map((entry) => ({ ...entry, productName: p.name }))
    )
    .sort((a, b) => a.qty - b.qty);

  const nonCancelled = orders.filter(
    (order) => order.status !== "cancelled" && order.status !== "returned"
  );
  const thisMonth = cairoMonth(new Date());
  const today = cairoDay(new Date());
  const monthOrders = nonCancelled.filter((order) => cairoMonth(new Date(order.createdAt)) === thisMonth);
  const monthSales = monthOrders.reduce((sum, order) => sum + order.total, 0);
  const todayCount = orders.filter((order) => cairoDay(new Date(order.createdAt)) === today).length;
  const newCount = orders.filter((order) => order.status === "new").length;
  const toShip = orders.filter((order) => order.status === "packed").length;
  const shipped = orders.filter((order) => order.status === "shipped").length;

  const t = {
    eyebrow: lang === "ar" ? "الاستوديو" : "Studio",
    title: lang === "ar" ? "كل حاجة في مكان واحد" : "Everything in one place",
    subtitle:
      lang === "ar"
        ? "من هنا تضيف منتج، تتابع أوردر، تشوف مبيعاتك، وتظبط العروض — من غير ما تفتكر أي رابط."
        : "Add products, follow orders, check sales and manage promos — without remembering any URL.",
    viewShop: lang === "ar" ? "افتح المتجر" : "Open the shop",
    productsTitle: lang === "ar" ? "المنتجات والصور" : "Products & photos",
    productsHint:
      lang === "ar"
        ? "أضف منتج بالصور والألوان والسعر، وعدّل أي حاجة في ثواني."
        : "Add a product with photos, colours and price — edit anything in seconds.",
    productsAction: lang === "ar" ? "افتح المنتجات" : "Open products",
    ordersTitle: lang === "ar" ? "الأوردرات" : "Orders",
    ordersHint:
      lang === "ar"
        ? "شوف كل طلب، غيّر حالته، وابعت رقم الشحن للعميل."
        : "See every order, change its status and send tracking to the customer.",
    ordersAction: lang === "ar" ? "افتح الأوردرات" : "Open orders",
    accountingTitle: lang === "ar" ? "الحسابات" : "Accounting",
    accountingHint:
      lang === "ar"
        ? "ربح كل طلب، المصاريف، تقرير الشهر، وتصدير Excel."
        : "Profit per order, expenses, monthly report and Excel export.",
    accountingAction: lang === "ar" ? "افتح الحسابات" : "Open accounting",
    reviewsTitle: lang === "ar" ? "التقييمات" : "Reviews",
    reviewsHint:
      lang === "ar"
        ? "راجع كلام العملاء، ووافق على اللي يظهر في صفحة المنتج."
        : "Read customer reviews and approve the ones shown on product pages.",
    reviewsAction: lang === "ar" ? "افتح التقييمات" : "Open reviews",
    shortcuts: lang === "ar" ? "اختصارات سريعة" : "Quick actions",
    addProduct: lang === "ar" ? "＋ إضافة منتج" : "＋ Add a product",
    stockShortcut: lang === "ar" ? "المخزون" : "Stock",
    settlementsShortcut: lang === "ar" ? "تسويات الشحن" : "COD settlement",
    protectionShortcut: lang === "ar" ? "الحماية والملخص" : "Protection & digest",
    promos: lang === "ar" ? "أكواد الخصم" : "Discount codes",
    categories: lang === "ar" ? "الفئات" : "Categories",
    newOrders: lang === "ar" ? "الأوردرات الجديدة" : "New orders",
    storeTitle: lang === "ar" ? "حالة المتجر" : "Shop status",
    live: lang === "ar" ? "منتج ظاهر في المتجر" : "products live",
    hidden: lang === "ar" ? "مخفي" : "hidden",
    monthSales: lang === "ar" ? "مبيعات الشهر" : "Sales this month",
    todayOrders: lang === "ar" ? "أوردر النهارده" : "orders today",
    waiting: lang === "ar" ? "في انتظار الموافقة" : "awaiting approval",
    stockAlerts: lang === "ar" ? "تنبيه مخزون" : "stock alerts",
    stockTitle: lang === "ar" ? "تنبيه مخزون قليل" : "Low stock alert",
    stockSoldOut: lang === "ar" ? "نفد" : "sold out",
    stockLeft: lang === "ar" ? "باقي" : "left",
    stockMore: lang === "ar" ? "و" : "and",
    stockMore2: lang === "ar" ? "تانيين" : "more",
    stockFix: lang === "ar" ? "افتح المنتجات وحدّث المخزون" : "Open products to update stock",
    signOut: lang === "ar" ? "تسجيل الخروج" : "Sign out",
    guideTitle: lang === "ar" ? "دليل الاستخدام السريع" : "Quick guide",
    guideItems:
      lang === "ar"
        ? [
            {
              href: "/admin/catalog",
              label: "المنتجات والصور",
              text: "زرار «إضافة منتج» فوق ← املأ الاسم والسعر والصورة ← خطوة «الألوان والمقاسات»: اكتب المقاسات مفصولة بفاصلة (S, M, L) وحدّد المخزون لكل مقاس ← احفظ. أي تعديل بيظهر في المتجر فورًا.",
            },
            {
              href: "/admin/orders",
              label: "الأوردرات",
              text: "كل طلب جديد بيظهر هنا. افتح الطلب وغيّر حالته (قيد التجهيز ← مع شركة الشحن)، وسلّم الطلبات الجاهزة جماعيًا لشركة الشحن من زرار التسليم. العميل بيشوف الحالة لحظيًا.",
            },
            {
              href: "/admin/accounting",
              label: "الحسابات",
              text: "الخزنة والمصروفات والمشتريات والموردون هنا. تقرير الشهر وزرار تنزيل Excel موجودين فوق — الأرقام مطابقة للشاشة.",
            },
            {
              href: "/admin/reviews",
              label: "التقييمات",
              text: "راجع تقييمات العملاء ووافق على اللي يظهر في الموقع. التقييمات الموثقة من أوردر متسلم بتظهر لوحدها فورًا.",
            },
            {
              href: "/admin/tavi",
              label: "محادثات TAVI",
              text: "شوف عملاءك سألوا مساعد TAVI عن إيه ورد عليهم بإيه — عشان تحسّن ردوده على الأسئلة الحقيقية.",
            },
            {
              href: "/admin/settings",
              label: "الإعدادات",
              text: "رسوم الشحن وروابط التواصل ونصوص الواجهة — كل قسم ليه زرار حفظ لوحده، والتعديل بيظهر في الموقع فورًا.",
            },
            {
              href: "/admin/catalog",
              label: "نسخة احتياطية",
              text: "من صفحة المنتجات: زرار «نسخة احتياطية (تنزيل)» بينزّل كل بيانات الكتالوج، وتقدر ترجّعها في أي وقت من «استعادة من نسخة».",
            },
            {
              href: "/admin/stock",
              label: "المخزون",
              text: "سجّل كل اللي معاك هنا: اكتب العدد المتاح لكل لون ومقاس، أو زوّد الكمية اللي وصلت على الموجود. تقدر تضيف مقاس أو لون جديد للمنتج من نفس الصفحة. كل طلب بيخصم مخزونه تلقائيًا، والإلغاء بيرجّعه. صفر يعني نفد.",
            },
            {
              href: "/admin/settlements",
              label: "تسويات الشحن (الكاش)",
              text: "لما شركة الشحن تبعتلك كشف التحصيل (CSV أو نص)، الصقه هنا. إحنا نطابقه مع أوردرات الكاش المتسلّمة: مين مطابق، مين فيه فرق، ومين لسه متحصّلش — واعتمد التحصيل بضغطة يتسجل في الخزنة/البنك تلقائيًا.",
            },
            {
              href: "/admin/protection",
              label: "الحماية والملخص اليومي",
              text: "محرك الحماية بيراقب كل أوردر جديد: أول أوردر كاش بمبلغ كبير، أوردرات متكررة، عميل مرتجع كتير — والعَلَم الأحمر بيوصلك فورًا. القائمة السوداء بترفض الأوردر قبل ما يتسجل. من هنا كمان تظبط إيميل الملخص اليومي وتبعته بزرار.",
            },
          ]
        : [
            {
              href: "/admin/catalog",
              label: "Products & photos",
              text: "Add product (top button) → name, price and photo → Colours & sizes step: type sizes comma-separated (S, M, L) and stock per size → Save. Every edit goes live instantly.",
            },
            {
              href: "/admin/orders",
              label: "Orders",
              text: "Every new order lands here. Open it and change the status (packing → with courier), or hand packed orders to the courier in bulk. Customers see updates instantly.",
            },
            {
              href: "/admin/accounting",
              label: "Accounting",
              text: "Treasury, expenses, purchases and suppliers live here. Monthly report and Excel download are at the top — figures match the screen.",
            },
            {
              href: "/admin/reviews",
              label: "Reviews",
              text: "Approve customer reviews before they appear on the site. Verified-delivery reviews publish automatically.",
            },
            {
              href: "/admin/tavi",
              label: "TAVI chats",
              text: "See what customers asked TAVI and how it answered — use it to improve its replies.",
            },
            {
              href: "/admin/settings",
              label: "Settings",
              text: "Shipping fees, social links and homepage texts — each section saves on its own and applies instantly.",
            },
            {
              href: "/admin/catalog",
              label: "Backup",
              text: "On the products page: the backup button downloads the whole catalog, and you can restore it anytime from Restore.",
            },
            {
              href: "/admin/stock",
              label: "Stock",
              text: "Register everything you hold: type the available quantity per colour and size, or add the received quantity on top. You can add a new size or colour to a product from the same page. Every order deducts its stock automatically, and cancelling restores it. Zero means sold out.",
            },
            {
              href: "/admin/settlements",
              label: "COD settlement",
              text: "When the courier sends its collection statement (CSV or text), paste it here. We match it to delivered COD orders: what matches, what differs in amount and what's still uncollected — approve collections in one click and they land in your cash/bank account.",
            },
            {
              href: "/admin/protection",
              label: "Protection & daily digest",
              text: "The protection engine checks every new order: big first COD orders, repeat orders, customers with many returns — flagged orders alert you instantly. The blacklist refuses an order before it's saved. You can also set the daily digest email and send it with one button.",
            },
          ],
  };

  return (
    <section className="pb-24 pt-[112px] md:pt-[128px]">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-bone/10 pb-6">
          <div>
            <p className="eyebrow">
              <span className="dot-live" />
              {t.eyebrow}
            </p>
            <h1 className="display mt-3 text-[clamp(2.1rem,5vw,3.4rem)]">{t.title}</h1>
            <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-bone/70">
              {t.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {t.viewShop}
            </a>
            <NotificationsBell lang={lang} />
            <AdminLogout label={t.signOut} />
          </div>
        </div>

        <div className="mt-7">
          <AdminNav />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <DashCard
            href="/admin/catalog"
            icon="box"
            title={t.productsTitle}
            stat={`${liveProducts}`}
            sub={`${lang === "ar" ? "منتج ظاهر" : "products live"}${
              hiddenProducts ? ` · ${hiddenProducts} ${t.hidden}` : ""
            } · ${catalog.categories.length} ${lang === "ar" ? "فئة" : "categories"} · ${activePromos} ${
              lang === "ar" ? "كود شغال" : "active codes"
            }${lowStock.length ? ` · ${lowStock.length} ${t.stockAlerts}` : ""}`}
            hint={t.productsHint}
            action={t.productsAction}
          />

          <DashCard
            href="/admin/orders"
            icon="truck"
            title={t.ordersTitle}
            stat={`${newCount}`}
            sub={`${lang === "ar" ? "طلب جديد" : "new"} · ${toShip} ${
              lang === "ar" ? "مستني الشحن" : "to pack"
            } · ${shipped} ${lang === "ar" ? "في الطريق" : "shipped"} · ${todayCount} ${
              lang === "ar" ? "النهارده" : "today"
            }`}
            hint={t.ordersHint}
            action={t.ordersAction}
            accent={newCount > 0}
          />

          <DashCard
            href="/admin/accounting"
            icon="chart"
            title={t.accountingTitle}
            stat={formatEGP(monthSales, lang)}
            sub={`${t.monthSales} · ${monthOrders.length} ${
              lang === "ar" ? "أوردر" : "orders"
            }`}
            hint={t.accountingHint}
            action={t.accountingAction}
          />

          <DashCard
            href="/admin/reviews"
            icon="star"
            title={t.reviewsTitle}
            stat={`${pendingReviews}`}
            sub={`${t.waiting} · ${reviews.length} ${lang === "ar" ? "تقييم" : "reviews"}`}
            hint={t.reviewsHint}
            action={t.reviewsAction}
            accent={pendingReviews > 0}
          />
        </div>

        <HealthTile />

        {lowStock.length > 0 && (
          <section className="mt-6 rounded-[3px] border border-sand/40 bg-sand/[0.07] p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2.5 text-[13px] font-medium text-sand">
                <span className="dot-live" />
                {t.stockTitle} ({lowStock.length})
              </h2>
              <Link
                href="/admin/catalog"
                className="rounded-full border border-sand/40 px-3.5 py-1.5 text-[9px] tracking-[0.12em] text-sand uppercase transition hover:border-sand"
              >
                {t.stockFix}
              </Link>
            </div>
            <ul className="mt-4 grid gap-2">
              {lowStock.slice(0, 6).map((entry, i) => (
                <li
                  key={i}
                  className="flex flex-wrap items-center gap-2.5 rounded-[3px] border border-bone/10 bg-[#0b0b0e]/60 px-3.5 py-2.5 text-[11.5px]"
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-bone/25"
                    style={{ background: entry.hex }}
                  />
                  <span className="text-bone/85">
                    {lang === "ar"
                      ? entry.productName.ar || entry.productName.en
                      : entry.productName.en || entry.productName.ar}
                  </span>
                  <span className="text-bone/55">
                    {lang === "ar"
                      ? entry.color.ar || entry.color.en
                      : entry.color.en || entry.color.ar}
                  </span>
                  <span dir="ltr" className="num rounded-full border border-bone/20 px-2 py-0.5 text-[10px] tabular-nums text-bone/70">
                    {entry.size}
                  </span>
                  <span
                    className={`ms-auto text-[10.5px] ${
                      entry.qty === 0 ? "text-[#e0a08c]" : "text-sand"
                    }`}
                  >
                    {entry.qty === 0
                      ? `${t.stockSoldOut} (0)`
                      : `${t.stockLeft} ${entry.qty}`}
                  </span>
                </li>
              ))}
            </ul>
            {lowStock.length > 6 && (
              <p className="mt-3 text-[10.5px] text-bone/55">
                {t.stockMore} {lowStock.length - 6} {t.stockMore2}
              </p>
            )}
          </section>
        )}

        <div className="mt-10 border-t border-bone/10 pt-6">
          <p className="text-[9px] tracking-[0.18em] text-bone/60 uppercase">{t.shortcuts}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/admin/catalog"
              className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/75 transition hover:border-bone hover:text-bone"
            >
              {t.addProduct}
            </Link>
            <Link
              href="/admin/stock"
              className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/75 transition hover:border-bone hover:text-bone"
            >
              {t.stockShortcut}
            </Link>
            <Link
              href="/admin/catalog#promos"
              className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/75 transition hover:border-bone hover:text-bone"
            >
              {t.promos}
            </Link>
            <Link
              href="/admin/catalog#categories"
              className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/75 transition hover:border-bone hover:text-bone"
            >
              {t.categories}
            </Link>
            <Link
              href="/admin/orders"
              className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/75 transition hover:border-bone hover:text-bone"
            >
              {t.newOrders}
            </Link>
            <Link
              href="/admin/settlements"
              className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/75 transition hover:border-bone hover:text-bone"
            >
              {t.settlementsShortcut}
            </Link>
            <Link
              href="/admin/protection"
              className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/75 transition hover:border-bone hover:text-bone"
            >
              {t.protectionShortcut}
            </Link>
          </div>
        </div>

        <div className="mt-10 border-t border-bone/10 pt-6">
          <p className="text-[9px] tracking-[0.18em] text-bone/60 uppercase">{t.guideTitle}</p>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {t.guideItems.map((g) => (
              <li key={g.href + g.label} className="rounded-[3px] border border-bone/12 bg-[#0b0b0e] px-4 py-3.5">
                <Link href={g.href} className="text-[12px] font-medium text-sand transition hover:text-bone">
                  {g.label}
                </Link>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-bone/60">{g.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
