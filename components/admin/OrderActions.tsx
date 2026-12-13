"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ADMIN_COPY, ADMIN_STATUSES, type AdminLang } from "@/lib/admin-copy";
import type { OrderStatus } from "@/lib/orders/types";

export function OrderActions({
  orderId,
  initialStatus,
  emailConfigured,
  lang,
}: {
  orderId: string;
  initialStatus: OrderStatus;
  emailConfigured: boolean;
  lang: AdminLang;
}) {
  const c = ADMIN_COPY[lang];
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus>(initialStatus);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  const save = async () => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(c.saveFailed);
      } else {
        setMessage(data.emailed ? c.statusEmailSent : c.saved);
        router.refresh();
      }
    } catch {
      setError(c.saveFailed);
    }
    setBusy(false);
  };

  const resend = async () => {
    setResending(true);
    setResendMessage("");
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resend: true }),
      });
      const data = await res.json();
      setResendMessage(
        res.ok && data.ok && data.emailed ? c.resendDone : c.resendFailed
      );
    } catch {
      setResendMessage(c.resendFailed);
    }
    setResending(false);
  };

  return (
    <div className="border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
      <p className="text-[9px] tracking-[0.2em] text-bone/35 uppercase">
        {c.changeStatus}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus)}
          className="field appearance-none pe-8 sm:w-[190px]"
          aria-label={c.status}
        >
          {ADMIN_STATUSES.map((value) => (
            <option key={value} value={value} className="bg-ink">
              {c.statusLabels[value]}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={save}
          disabled={busy || status === initialStatus}
          className="btn btn-bone min-w-[150px]"
        >
          <span>{busy ? c.saving : c.saveStatus}</span>
        </button>
      </div>

      {(message || error) && (
        <p className={`mt-3 text-[11px] ${error ? "text-[#e0a08c]" : "text-sand"}`}>
          {error || message}
        </p>
      )}

      <div className="mt-6 border-t border-bone/10 pt-5">
        <p className="text-[9px] tracking-[0.2em] text-bone/35 uppercase">
          {c.emails}
        </p>
        {emailConfigured ? (
          <>
            <button
              type="button"
              onClick={resend}
              disabled={resending}
              className="btn btn-outline mt-3 min-w-[190px]"
            >
              <span>{resending ? c.resending : c.resend}</span>
            </button>
            {resendMessage && (
              <p className="mt-2 text-[11px] text-bone/50">{resendMessage}</p>
            )}
          </>
        ) : (
          <p className="mt-3 text-[11px] leading-relaxed text-bone/40">
            {c.emailDisabled}
          </p>
        )}
      </div>
    </div>
  );
}
