"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminLogout({ label }: { label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        setBusy(true);
        await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
        router.refresh();
        setBusy(false);
      }}
      disabled={busy}
      className="text-[10px] tracking-[0.14em] text-bone/65 uppercase underline underline-offset-4 transition hover:text-bone"
    >
      {label}
    </button>
  );
}
