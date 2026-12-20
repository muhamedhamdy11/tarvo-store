import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminNav } from "@/components/admin/AdminNav";
import { ProtectionManager } from "@/components/admin/ProtectionManager";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";
import type { AdminLang } from "@/lib/admin-copy";
import { RETURN_REASON_COPY } from "@/lib/orders/protection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio protection & digest",
  robots: { index: false, follow: false },
};

export default async function AdminProtectionPage() {
  const store = await cookies();
  const lang: AdminLang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";

  if (!adminConfigured()) {
    return (
      <section className="pb-24 pt-[120px]">
        <div className="wrap max-w-2xl">
          <p className="eyebrow">
            <span className="dot-live" />
            {lang === "ar" ? "الاستوديو — الحماية" : "Studio — Protection"}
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

  const reasonLabels: Record<string, string> = Object.fromEntries(
    Object.entries(RETURN_REASON_COPY).map(([key, copy]) => [key, copy[lang]])
  );

  return (
    <section className="pb-24 pt-[112px] md:pt-[128px]">
      <div className="wrap">
        <AdminNav />
        <ProtectionManager reasonLabels={reasonLabels} />
      </div>
    </section>
  );
}
