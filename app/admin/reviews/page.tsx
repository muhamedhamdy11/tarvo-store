import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminLogout } from "@/components/admin/AdminLogout";
import { AdminNav } from "@/components/admin/AdminNav";
import { ReviewsManager } from "@/components/admin/ReviewsManager";
import { NotificationsBell } from "@/components/admin/NotificationsBell";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reviews — Studio",
  robots: { index: false, follow: false },
};

export default async function AdminReviewsPage() {
  const store = await cookies();
  const lang: AdminLang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";
  const c = ADMIN_COPY[lang];

  if (!adminConfigured()) {
    return (
      <section className="pb-24 pt-[120px]">
        <div className="wrap max-w-2xl">
          <h1 className="display text-[clamp(2rem,5vw,3.2rem)]">{c.configTitle}</h1>
          <p className="mt-4 text-[13px] leading-relaxed text-bone/70">{c.configCopy}</p>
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
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-bone/10 pb-6">
          <div>
            <p className="eyebrow">
              <span className="dot-live" />
              {c.studio}
            </p>
            <h1 className="display mt-3 text-[clamp(2rem,5vw,3.4rem)]">
              {c.reviewsTitle}
            </h1>
            <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-bone/70">
              {c.reviewsHint}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/orders"
              className="rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {c.detailBack}
            </Link>
            <NotificationsBell lang={lang} />
            <AdminLogout label={c.signOut} />
          </div>
        </div>
        <ReviewsManager lang={lang} />
      </div>
    </section>
  );
}
