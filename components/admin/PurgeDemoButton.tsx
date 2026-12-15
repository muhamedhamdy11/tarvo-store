"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const C = {
  ar: {
    button: (n: number) => `حذف الأوردرات التجريبية (${n})`,
    confirm: (n: number) =>
      `متأكد؟ هيتمسح ${n} أوردر تجريبي نهائيًا وهتتصفّر أرقامهم. أوردرات الكاش الحقيقية مش هتتأثر.`,
    yes: "أيوا، امسح",
    no: "لا",
    failed: "مقدرناش نمسح — جرّب تاني.",
  },
  en: {
    button: (n: number) => `Delete demo orders (${n})`,
    confirm: (n: number) =>
      `Sure? ${n} demo order(s) will be permanently deleted and their numbers cleared. Real cash orders are unaffected.`,
    yes: "Yes, delete",
    no: "No",
    failed: "Couldn't delete — try again.",
  },
} as const;

/** Deletes DEMO orders only (owner cleanup after testing). */
export function PurgeDemoButton({
  lang,
  demoCount,
}: {
  lang: "ar" | "en";
  demoCount: number;
}) {
  const c = C[lang];
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (demoCount <= 0) return null;

  const run = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/admin/orders/purge-demo", { method: "POST" });
      const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !data?.ok) throw new Error("purge failed");
      setConfirming(false);
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (confirming) {
    return (
      <span className="flex flex-wrap items-center gap-2 text-[11px] text-bone/65">
        <span>{c.confirm(demoCount)}</span>
        <button
          type="button"
          disabled={busy}
          onClick={() => void run()}
          className="rounded-full border border-[#b4543e]/60 px-3.5 py-1.5 text-[10px] tracking-[0.12em] text-[#e0a08c] uppercase transition hover:bg-[#b4543e]/15 disabled:opacity-40"
        >
          {c.yes}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className="rounded-full border border-bone/20 px-3.5 py-1.5 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone"
        >
          {c.no}
        </button>
        {failed && <span className="text-[#e0a08c]">{c.failed}</span>}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="rounded-full border border-[#b4543e]/50 px-4 py-2 text-[9.5px] tracking-[0.14em] text-[#e0a08c] uppercase transition hover:border-[#b4543e] hover:bg-[#b4543e]/10"
    >
      {c.button(demoCount)}
    </button>
  );
}
