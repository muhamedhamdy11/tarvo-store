"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import type { OrderStatus } from "@/lib/orders/types";

const ADMIN_STATUSES: OrderStatus[] = [
  "new",
  "packed",
  "shipped",
  "in_transit",
  "delivered",
  "returned",
  "cancelled",
];

const FLOW: OrderStatus[] = ["new", "packed", "shipped", "in_transit", "delivered"];

/**
 * Status changer for the top of the order page. The same control lives inside
 * OrderActions at the bottom; this one exists because that is 2,400px down the
 * page and shipping an order is a daily action.
 */
export function OrderStatusControl({
  orderId,
  initialStatus,
  lang,
}: {
  orderId: string;
  initialStatus: OrderStatus;
  lang: AdminLang;
}) {
  const c = ADMIN_COPY[lang];
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus>(initialStatus);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const flowIdx = FLOW.indexOf(initialStatus);
  const nextStatus =
    flowIdx >= 0 && flowIdx < FLOW.length - 1 ? FLOW[flowIdx + 1] : null;
  const nextLabel =
    nextStatus === "packed"
      ? c.nextPreparing
      : nextStatus === "shipped"
        ? c.nextHanded
        : nextStatus === "in_transit"
          ? c.nextInTransit
          : nextStatus === "delivered"
            ? c.nextDelivered
            : "";

  const save = async (target: OrderStatus = status) => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: target }),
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

  return (
    <div className="mt-6 border border-bone/12 bg-[#0b0b0e] px-4 py-4 md:px-5">
      <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
        {c.changeStatus}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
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
          onClick={() => void save()}
          disabled={busy || status === initialStatus}
          className="btn btn-bone min-w-[150px]"
        >
          <span>{busy ? c.saving : c.saveStatus}</span>
        </button>
        {nextStatus && (
          <button
            type="button"
            onClick={() => {
              setStatus(nextStatus);
              void save(nextStatus);
            }}
            disabled={busy}
            className="btn btn-outline min-w-[170px]"
          >
            <span>{nextLabel}</span>
            <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
              <path
                d="M5 12h14m-6-6 6 6-6 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
        {message && <span className="text-[11px] text-sand">{message}</span>}
        {error && <span className="text-[11px] text-[#e0a08c]">{error}</span>}
      </div>
    </div>
  );
}
