import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminNav } from "@/components/admin/AdminNav";
import { SettlementsManager } from "@/components/admin/SettlementsManager";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";
import type { AdminLang } from "@/lib/admin-copy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio COD settlement",
  robots: { index: false, follow: false },
};

export default async function AdminSettlementsPage() {
  const store = await cookies();
  const lang: AdminLang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";

  if (!adminConfigured()) {
    return (
      <section className="pb-24 pt-[120px]">
        <div className="wrap max-w-2xl">
          <p className="eyebrow">
            <span className="dot-live" />
            {lang === "ar" ? "الاستوديو — تسويات الشحن" : "Studio — COD settlement"}
          </p>
          <h1 className="display mt-4 text-[clamp(2rem,5vw,3.2rem)]">
            {lang === "ar" ? "لوحة التحكم مش مُهيّأة بعد" : "Dashboard not configured yet"}
          </h1>
          <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-bone/50">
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

  return (
    <section className="pb-24 pt-[112px] md:pt-[128px]">
      <div className="wrap">
        <AdminNav />
        <SettlementsManager />
      </div>
    </section>
  );
}
