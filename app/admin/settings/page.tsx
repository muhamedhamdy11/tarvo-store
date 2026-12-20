import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminLogout } from "@/components/admin/AdminLogout";
import { AdminNav } from "@/components/admin/AdminNav";
import { SettingsManager } from "@/components/admin/SettingsManager";
import { NotificationsBell } from "@/components/admin/NotificationsBell";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";
import { getCatalogState } from "@/lib/catalog/store";
import { paymobConfigured } from "@/lib/payments/paymob";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings — Studio",
  robots: { index: false, follow: false },
};

const C = {
  ar: {
    title: "الإعدادات",
    hint: "كل أقسام المتجر هنا: الرسوم والروابط ونصوص الواجهة. كل قسم ليه زرار حفظ لوحده، والتغيير بيظهر على الموقع فورًا بعد الحفظ.",
  },
  en: {
    title: "Settings",
    hint: "Every store section lives here: fees, social links and homepage copy. Each section saves on its own and applies to the site immediately.",
  },
} as const;

export default async function AdminSettingsPage() {
  const store = await cookies();
  const lang: AdminLang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";
  const c0 = ADMIN_COPY[lang];
  const c = C[lang];

  if (!adminConfigured()) {
    return (
      <section className="pb-24 pt-[120px]">
        <div className="wrap max-w-2xl">
          <h1 className="display text-[clamp(2rem,5vw,3.2rem)]">{c0.configTitle}</h1>
          <p className="mt-4 text-[13px] leading-relaxed text-bone/70">{c0.configCopy}</p>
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

  const state = await getCatalogState();
  const onlineWallet =
    (process.env.PAYMENT_MODE || "demo").toLowerCase() === "paymob" &&
    paymobConfigured();

  return (
    <section className="pb-24 pt-[112px] md:pt-[128px]">
      <div className="wrap">
        <AdminNav />
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-bone/10 pb-6">
          <div>
            <p className="eyebrow">
              <span className="dot-live" />
              {c0.studio}
            </p>
            <h1 className="display mt-3 text-[clamp(2rem,5vw,3.4rem)]">{c.title}</h1>
            <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-bone/70">{c.hint}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {c0.back}
            </Link>
            <NotificationsBell lang={lang} />
            <AdminLogout label={c0.signOut} />
          </div>
        </div>
        <SettingsManager lang={lang} initial={state.settings} onlineWallet={onlineWallet} />
      </div>
    </section>
  );
}
