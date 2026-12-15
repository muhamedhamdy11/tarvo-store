"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";

const C = {
  ar: {
    title: "حالة النظام",
    database: "قاعدة البيانات",
    databaseSupabase: "Supabase (سحابة)",
    databaseLocal: "ملفات محلية (تجربة)",
    payments: "بوابة الدفع",
    paymentsDemo: "تجريبي — الكاش شغال",
    paymentsLive: "مفعّلة",
    email: "إيميل التأكيدات",
    emailOn: "مفعّل",
    emailOff: "مش مفعّل — محتاج دومين",
    backup: "آخر نسخة احتياطية (من هذا الجهاز)",
    backupNever: "لم تنزّل نسخة بعد",
    backupToday: "الننهارده",
    backupYesterday: "أمس",
    backupDays: (n: number) => `منذ ${n} أيام`,
  },
  en: {
    title: "System status",
    database: "Database",
    databaseSupabase: "Supabase (cloud)",
    databaseLocal: "Local files (dev)",
    payments: "Payment gateway",
    paymentsDemo: "Demo — COD works",
    paymentsLive: "Live",
    email: "Confirmation emails",
    emailOn: "Enabled",
    emailOff: "Not enabled — needs domain",
    backup: "Last backup (this device)",
    backupNever: "No backup downloaded yet",
    backupToday: "Today",
    backupYesterday: "Yesterday",
    backupDays: (n: number) => `${n} days ago`,
  },
} as const;

/** At-a-glance system health on the studio home (from /api/health). */
export function HealthTile() {
  const { lang } = useLang();
  const c = C[lang === "en" ? "en" : "ar"];
  const [health, setHealth] = useState<{
    supabase?: boolean;
    payments?: string;
    email?: boolean;
  } | null>(null);
  const [backupLabel, setBackupLabel] = useState<string>("");

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const res = await fetch("/api/health");
        const d = (await res.json().catch(() => null)) as typeof health;
        if (alive) setHealth(d);
      } catch {
        /* tile stays in loading state */
      }
    })();
    try {
      const raw = window.localStorage.getItem("tarvo_last_backup_at");
      if (!raw) {
        setBackupLabel(c.backupNever);
      } else {
        const days = Math.floor((Date.now() - Date.parse(raw)) / 86400000);
        setBackupLabel(
          days <= 0 ? c.backupToday : days === 1 ? c.backupYesterday : c.backupDays(days)
        );
      }
    } catch {
      setBackupLabel(c.backupNever);
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows: Array<{ label: string; value: string; ok: boolean | null }> = [
    {
      label: c.database,
      value: health ? (health.supabase ? c.databaseSupabase : c.databaseLocal) : "…",
      ok: health ? !!health.supabase : null,
    },
    {
      label: c.payments,
      value: health ? (health.payments === "demo" ? c.paymentsDemo : c.paymentsLive) : "…",
      ok: health ? health.payments !== "demo" : null,
    },
    {
      label: c.email,
      value: health ? (health.email ? c.emailOn : c.emailOff) : "…",
      ok: health ? !!health.email : null,
    },
    { label: c.backup, value: backupLabel || "…", ok: null },
  ];

  return (
    <section className="mt-6 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
      <h2 className="flex items-center gap-2.5 text-[13px] font-medium text-bone/85">
        <span className="dot-live" />
        {c.title}
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => (
          <div key={r.label} className="rounded-[3px] border border-bone/10 px-3.5 py-3">
            <p className="text-[9px] tracking-[0.16em] text-bone/50 uppercase">{r.label}</p>
            <p className="mt-1.5 flex items-center gap-2 text-[12px] text-bone/85">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  r.ok === null ? "bg-bone/40" : r.ok ? "bg-sand" : "bg-[#c17a63]"
                }`}
              />
              {r.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
