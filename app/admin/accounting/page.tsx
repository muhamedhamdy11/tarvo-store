import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminNav } from "@/components/admin/AdminNav";
import { AccountingDashboard } from "@/components/admin/AccountingDashboard";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";
import type { AdminLang } from "@/lib/admin-copy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio accounting",
  robots: { index: false, follow: false },
};

export default async function AdminAccountingPage() {
  const store = await cookies();
  const lang: AdminLang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";

  if (!adminConfigured()) {
    return (
      <section className="pb-24 pt-[120px]">
        <div className="wrap max-w-2xl">
          <p className="eyebrow">
            <span className="dot-live" />
            {lang === "ar" ? "الاستوديو — المحاسبة" : "Studio — Accounting"}
          </p>
          <h1 className="display mt-4 text-[clamp(2rem,5vw,3.2rem)]">
            {lang === "ar" ? "المحاسبة غير مُهيّأة بعد" : "Accounting not configured yet"}
          </h1>
          <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-bone/50">
            {lang === "ar"
              ? "أضف ADMIN_PASSWORD إلى متغيرات البيئة، ثم سجّل الدخول لإدارة المحاسبة."
              : "Add ADMIN_PASSWORD to your environment variables, then sign in to use accounting."}
          </p>
          <a
            href="/admin/orders"
            className="mt-8 inline-block text-[10px] tracking-[0.14em] text-bone/45 uppercase underline underline-offset-4 transition hover:text-bone"
          >
            {lang === "ar" ? "العودة للأوردرات" : "Back to orders"}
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

  return (
    <section className="pb-24 pt-[112px] md:pt-[128px]">
      <div className="wrap">
        <AdminNav />
        <AccountingDashboard initialLang={lang} />
      </div>
    </section>
  );
}
