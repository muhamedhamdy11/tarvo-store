import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminLogout } from "@/components/admin/AdminLogout";
import { AdminNav } from "@/components/admin/AdminNav";
import { NotificationsBell } from "@/components/admin/NotificationsBell";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import { adminConfigured, isAdmin } from "@/lib/orders/auth";
import { listTaviEntries, type TaviEntry } from "@/lib/assistant/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "TAVI chats — Studio",
  robots: { index: false, follow: false },
};

const C = {
  ar: {
    title: "محادثات TAVI",
    hint: "كل محادثة العميل عملها مع TAVI بتتسجل هنا — شوف الناس بتسأل عن إيه وردود TAVI عليها. (رسائل تتبع الطلب اللي فيها رقم موبايل/إيميل ما بتتسجلش.)",
    empty: "لسه مافيش محادثات متسجلة. أول ما عميل يكلم TAVI هتظهر هنا.",
    customer: "العميل",
    tavi: "TAVI",
    turns: "رسالة",
    page: "الصفحة",
    latestFirst: "الأحدث أولًا",
  },
  en: {
    title: "TAVI conversations",
    hint: "Every chat a customer has with TAVI is logged here — see what people ask and how TAVI answered. (Order-tracking identifier turns are never logged.)",
    empty: "No conversations logged yet. The first customer chat will appear here.",
    customer: "Customer",
    tavi: "TAVI",
    turns: "messages",
    page: "Page",
    latestFirst: "Newest first",
  },
} as const;

export default async function AdminTaviPage() {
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

  const entries = await listTaviEntries(300);

  // Group by session (newest session first; turns chronological inside).
  const groups = new Map<string, TaviEntry[]>();
  for (const e of entries) {
    const list = groups.get(e.sessionId) ?? [];
    list.push(e);
    groups.set(e.sessionId, list);
  }
  const sessions = [...groups.values()].map((list) => ({
    entries: [...list].reverse(),
    latest: list[0],
  }));

  const fmt = (iso: string) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Cairo",
    }).format(new Date(iso));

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
              href="/admin/orders"
              className="rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {c0.detailBack}
            </Link>
            <NotificationsBell lang={lang} />
            <AdminLogout label={c0.signOut} />
          </div>
        </div>

        <div className="mt-8 space-y-4">
          {sessions.length === 0 ? (
            <p className="rounded-[3px] border border-bone/12 bg-[#0b0b0e] px-4 py-6 text-[12.5px] text-bone/65">
              {c.empty}
            </p>
          ) : (
            sessions.map((s, gi) => (
              <details
                key={s.latest.sessionId || `g-${gi}`}
                className="group rounded-[3px] border border-bone/12 bg-[#0b0b0e] px-4 py-3"
                open={gi === 0}
              >
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
                  <span className="num tabular-nums text-sand">{fmt(s.latest.ts)}</span>
                  <span className="text-bone/60">
                    {s.entries.length * 2} {c.turns}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-bone/85">
                    {s.entries[s.entries.length - 1]?.user}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-bone/60">
                    {s.latest.path}
                  </span>
                </summary>
                <div className="mt-3 space-y-2.5 border-t border-bone/10 pt-3">
                  {s.entries.map((e) => (
                    <div key={e.id} className="space-y-1.5">
                      {e.user && (
                        <p className="max-w-[85%] rounded-[10px] bg-sand/15 px-3 py-2 text-[12px] leading-relaxed text-bone/90">
                          <span className="mb-0.5 block text-[9px] font-semibold uppercase tracking-[0.12em] text-sand">
                            {c.customer}
                          </span>
                          {e.user}
                        </p>
                      )}
                      {e.assistant && (
                        <p className="max-w-[85%] rounded-[10px] border border-bone/10 bg-bone/[0.05] px-3 py-2 text-[12px] leading-relaxed text-bone/80">
                          <span className="mb-0.5 block text-[9px] font-semibold uppercase tracking-[0.12em] text-bone/70">
                            {c.tavi}
                          </span>
                          {e.assistant}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
