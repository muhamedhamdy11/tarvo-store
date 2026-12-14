"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import {
  buildHandoffRows,
  whatsappHandoffText,
  type HandoffOrder,
} from "@/lib/orders/handoff";
import { downloadSimpleXlsx } from "@/lib/accounting/excel";

const PHONE_KEY = "tarvo_courier_phone";

export function BulkHandoff({
  orders,
  lang,
}: {
  orders: HandoffOrder[];
  lang: AdminLang;
}) {
  const c = ADMIN_COPY[lang];
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [carrier, setCarrier] = useState("");
  const [cost, setCost] = useState("");
  const [trackingLines, setTrackingLines] = useState("");
  const [courierPhone, setCourierPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PHONE_KEY);
      if (saved) setCourierPhone(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const persistPhone = (v: string) => {
    setCourierPhone(v);
    try {
      window.localStorage.setItem(PHONE_KEY, v);
    } catch {
      /* ignore */
    }
  };

  const chosen = orders.filter((o) => selected.includes(o.id));
  const effective = chosen.length > 0 ? chosen : orders;

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const execute = async () => {
    if (busy || chosen.length === 0 || !carrier.trim()) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const trackingNumbers = trackingLines
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
      const res = await fetch("/api/admin/orders/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: chosen.map((o) => o.id),
          carrier: carrier.trim(),
          cost: Number(cost) || 0,
          trackingNumbers,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        updated?: string[];
        skipped?: Array<{ id: string; reason: string }>;
      } | null;
      if (!res.ok || !data?.ok) {
        setError(c.handoffFailed);
      } else {
        const skippedTxt =
          data.skipped && data.skipped.length > 0
            ? ` — ${c.handoffSkipped} ${data.skipped.map((s) => s.id).join(", ")}`
            : "";
        setMessage(
          `${data.updated?.length ?? 0} ${c.handoffDone}${skippedTxt}`
        );
        setSelected([]);
        setTrackingLines("");
        router.refresh();
      }
    } catch {
      setError(c.handoffFailed);
    }
    setBusy(false);
  };

  const downloadSheet = () => {
    if (effective.length === 0) return;
    downloadSimpleXlsx(
      buildHandoffRows(effective, lang),
      lang === "ar" ? "كشف تسليم" : "Handoff",
      `tarvo-handoff-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const sendWhatsApp = () => {
    const digits = courierPhone.replace(/\D/g, "");
    if (!digits || effective.length === 0) return;
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(
      whatsappHandoffText(effective, lang)
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="mt-8 border border-sand/30 bg-sand/[0.03] p-5 md:p-6">
      <p className="text-[10px] tracking-[0.2em] text-sand uppercase">
        {c.handoffTitle}
      </p>
      <p className="mt-2 max-w-3xl text-[11.5px] leading-relaxed text-bone/50">
        {c.handoffHint}
      </p>

      {orders.length === 0 ? (
        <p className="mt-4 text-[12px] text-bone/65">{c.handoffEmpty}</p>
      ) : (
        <>
          <ul className="mt-5 divide-y divide-bone/8">
            {orders.map((o) => (
              <li key={o.id}>
                <label className="flex cursor-pointer items-center gap-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected.includes(o.id)}
                    onChange={() => toggle(o.id)}
                    className="h-4 w-4 shrink-0 accent-[#c9ad8b]"
                  />
                  <span className="num text-[11px] tabular-nums tracking-[0.05em] text-sand">
                    {o.id}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12px] text-bone/75">
                    {o.customer.first} {o.customer.last}
                    <span className="text-bone/60">
                      {" "}
                      · {o.customer.governorate} · {o.customer.phone}
                    </span>
                  </span>
                  <span className="num shrink-0 text-[11px] tabular-nums text-bone/60">
                    {o.total} {lang === "ar" ? "ج.م" : "EGP"}
                  </span>
                </label>
              </li>
            ))}
          </ul>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="field-label">{c.handoffCarrier}</span>
              <input
                className="field"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder={c.handoffCarrier}
                autoComplete="off"
              />
            </label>
            <label className="block">
              <span className="field-label">{c.handoffCost}</span>
              <input
                className="field"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                type="number"
                min={0}
                step="0.01"
                dir="ltr"
                inputMode="decimal"
              />
            </label>
            <label className="block">
              <span className="field-label">{c.handoffPhone}</span>
              <input
                className="field"
                value={courierPhone}
                onChange={(e) => persistPhone(e.target.value)}
                dir="ltr"
                inputMode="tel"
                placeholder="2010xxxxxxxx"
              />
            </label>
            <label className="block">
              <span className="field-label">{c.handoffTracking}</span>
              <textarea
                className="field min-h-[64px]"
                value={trackingLines}
                onChange={(e) => setTrackingLines(e.target.value)}
                dir="ltr"
                autoComplete="off"
              />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void execute()}
              disabled={busy || chosen.length === 0 || !carrier.trim()}
              className="btn btn-bone min-w-[210px]"
            >
              <span>
                {busy
                  ? c.saving
                  : `${c.handoffExecute}${
                      chosen.length > 0 ? ` (${chosen.length} ${c.handoffSelected})` : ""
                    }`}
              </span>
            </button>
            <button
              type="button"
              onClick={downloadSheet}
              className="btn btn-outline min-w-[180px]"
            >
              <span>{c.handoffExcel}</span>
            </button>
            <button
              type="button"
              onClick={sendWhatsApp}
              disabled={!courierPhone.replace(/\D/g, "")}
              className="btn btn-outline min-w-[180px]"
            >
              <span>{c.handoffWhatsapp}</span>
            </button>
          </div>

          {message && <p className="mt-3 text-[11.5px] text-sand">{message}</p>}
          {error && <p className="mt-3 text-[11.5px] text-[#e0a08c]">{error}</p>}
        </>
      )}
    </div>
  );
}
