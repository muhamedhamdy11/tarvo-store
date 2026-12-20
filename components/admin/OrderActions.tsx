"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ADMIN_COPY, ADMIN_STATUSES, type AdminLang } from "@/lib/admin-copy";
import { RETURN_REASONS } from "@/lib/orders/types";
import { RETURN_REASON_COPY } from "@/lib/orders/protection";
import type { OrderReturnInfo, OrderShipment, OrderStatus, ReturnReason } from "@/lib/orders/types";

export function OrderActions({
  orderId,
  initialStatus,
  emailConfigured,
  lang,
  payment,
  paymentStatus,
  orderMode,
  walletNumber,
  walletName,
  collectedAt,
  collectedAmount,
  collectedLabel,
  accounts,
  initialShipment,
  statusHistory,
  initialReturnInfo,
}: {
  orderId: string;
  initialStatus: OrderStatus;
  emailConfigured: boolean;
  lang: AdminLang;
  payment: string;
  paymentStatus: string;
  orderMode?: string;
  walletNumber?: string;
  walletName?: string;
  collectedAt?: string;
  collectedAmount?: number;
  collectedLabel?: string;
  accounts: Array<{ id: string; name: string }>;
  initialShipment?: OrderShipment;
  statusHistory?: Array<{ status: OrderStatus; atLabel: string }>;
  initialReturnInfo?: OrderReturnInfo;
}) {
  const c = ADMIN_COPY[lang];
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus>(initialStatus);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [resending, setResending] = useState(false);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [collecting, setCollecting] = useState(false);
  const [collectMsg, setCollectMsg] = useState("");
  const [walletPaid, setWalletPaid] = useState(paymentStatus === "paid");
  const [walletBusy, setWalletBusy] = useState(false);
  const [walletMsg, setWalletMsg] = useState("");
  const [resendMessage, setResendMessage] = useState("");

  const [carrier, setCarrier] = useState(initialShipment?.carrier ?? "");
  const [trackingNumber, setTrackingNumber] = useState(
    initialShipment?.trackingNumber ?? ""
  );
  const [trackingUrl, setTrackingUrl] = useState(
    initialShipment?.trackingUrl ?? ""
  );
  const [shipCost, setShipCost] = useState(
    initialShipment?.cost !== undefined ? String(initialShipment.cost) : ""
  );
  const [busyShip, setBusyShip] = useState(false);
  const [returnReason, setReturnReason] = useState<ReturnReason>(
    initialReturnInfo?.reason ?? "refused"
  );
  const [returnNote, setReturnNote] = useState(initialReturnInfo?.note ?? "");

  const FLOW: OrderStatus[] = ["new", "packed", "shipped", "in_transit", "delivered"];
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

  const save = async (
    targetStatus: OrderStatus = status,
    includeShipment = false
  ) => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          ...(targetStatus === "returned"
            ? { returnReason, returnNote }
            : {}),
          ...(includeShipment
            ? { shipment: { carrier, trackingNumber, trackingUrl, cost: Number(shipCost) || 0 } }
            : {}),
        }),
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

  const quickSave = () => {
    if (!nextStatus) return;
    setStatus(nextStatus);
    void save(nextStatus, true);
  };

  const saveShipmentOnly = async () => {
    setBusyShip(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shipment: { carrier, trackingNumber, trackingUrl, cost: Number(shipCost) || 0 },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(c.saveFailed);
      } else {
        setMessage(c.shipmentSaved);
        router.refresh();
      }
    } catch {
      setError(c.saveFailed);
    }
    setBusyShip(false);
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

  const confirmWalletTransfer = async () => {
    setWalletBusy(true);
    setWalletMsg("");
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmWalletTransfer: true, accountId }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setWalletPaid(true);
        setWalletMsg(c.walletConfirmDone);
        router.refresh();
      } else {
        setWalletMsg(c.saveFailed);
      }
    } catch {
      setWalletMsg(c.saveFailed);
    }
    setWalletBusy(false);
  };

  const collect = async () => {
    setCollecting(true);
    setCollectMsg("");
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collect: true, accountId }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setCollectMsg(c.collectedDone);
        router.refresh();
      } else {
        setCollectMsg(c.saveFailed);
      }
    } catch {
      setCollectMsg(c.saveFailed);
    }
    setCollecting(false);
  };

  return (
    <div className="border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
      <div className="mb-6 border-b border-bone/10 pb-6">
        <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
          {c.shipmentTitle}
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-bone/65">
          {c.shipmentHint}
        </p>
        <div className="mt-4 grid gap-3">
          <input
            className="field"
            value={carrier}
            onChange={(e) => setCarrier(e.target.value)}
            placeholder={c.carrier}
            aria-label={c.carrier}
            autoComplete="off"
          />
          <input
            className="field"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            placeholder={c.trackingNumber}
            aria-label={c.trackingNumber}
            autoComplete="off"
            dir="ltr"
          />
          <input
            className="field"
            value={trackingUrl}
            onChange={(e) => setTrackingUrl(e.target.value)}
            placeholder={c.trackingUrl}
            aria-label={c.trackingUrl}
            autoComplete="off"
            dir="ltr"
            inputMode="url"
          />
          <input
            className="field"
            value={shipCost}
            onChange={(e) => setShipCost(e.target.value)}
            placeholder={c.shipCostLabel}
            aria-label={c.shipCostLabel}
            autoComplete="off"
            dir="ltr"
            inputMode="decimal"
            type="number"
            min={0}
            step="0.01"
          />
        </div>
        <button
          type="button"
          onClick={() => void saveShipmentOnly()}
          disabled={busyShip}
          className="btn btn-outline mt-3 min-w-[190px]"
        >
          <span>{busyShip ? c.saving : c.saveShipment}</span>
        </button>
      </div>

      <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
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
          onClick={() => void save()}
          disabled={busy || status === initialStatus}
          className="btn btn-bone min-w-[150px]"
        >
          <span>{busy ? c.saving : c.saveStatus}</span>
        </button>
        {nextStatus && (
          <button
            type="button"
            onClick={quickSave}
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
      </div>

      {status === "returned" && (
        <div className="mt-4 rounded-[3px] border border-[#e0a08c]/30 bg-[#e0a08c]/[0.04] p-4">
          <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
            {c.returnTitle}
          </p>
          <p className="mt-2 text-[10.5px] leading-relaxed text-bone/60">
            {c.returnHint}
          </p>
          <div className="mt-3 grid gap-3">
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value as ReturnReason)}
              className="field appearance-none pe-8"
              aria-label={c.returnReasonLabel}
            >
              {RETURN_REASONS.map((reason) => (
                <option key={reason} value={reason} className="bg-ink">
                  {RETURN_REASON_COPY[reason][lang]}
                </option>
              ))}
            </select>
            <input
              className="field"
              value={returnNote}
              onChange={(e) => setReturnNote(e.target.value)}
              placeholder={c.returnNoteLabel}
              aria-label={c.returnNoteLabel}
              maxLength={300}
              autoComplete="off"
            />
          </div>
        </div>
      )}

      {initialReturnInfo && initialStatus === "returned" && (
        <p className="mt-3 text-[10.5px] text-[#e0a08c]">
          {c.returnTitle}: {RETURN_REASON_COPY[initialReturnInfo.reason]?.[lang] ?? initialReturnInfo.reason}
          {initialReturnInfo.note ? ` · ${initialReturnInfo.note}` : ""}
        </p>
      )}

      {(message || error) && (
        <p className={`mt-3 text-[11px] ${error ? "text-[#e0a08c]" : "text-sand"}`}>
          {error || message}
        </p>
      )}

      {statusHistory && statusHistory.length > 0 && (
        <div className="mt-5 border-t border-bone/10 pt-4">
          <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
            {c.historyTitle}
          </p>
          <ul className="mt-2 space-y-1">
            {[...statusHistory].reverse().map((e, i) => (
              <li
                key={`${e.status}-${i}`}
                className="flex items-baseline justify-between gap-3 text-[10.5px] text-bone/70"
              >
                <span>{c.statusLabels[e.status]}</span>
                <span dir="ltr" className="tabular-nums">
                  {e.atLabel}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 border-t border-bone/10 pt-5">
        <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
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
              <p className="mt-2 text-[11px] text-bone/70">{resendMessage}</p>
            )}
          </>
        ) : (
          <p className="mt-3 text-[11px] leading-relaxed text-bone/65">
            {c.emailDisabled}
          </p>
        )}
      </div>

      {payment === "wallet" &&
        orderMode === "manual" &&
        (paymentStatus === "pending" || paymentStatus === "paid") && (
        <div className="mt-6 border-t border-bone/10 pt-5">
          <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
            {c.walletTitle}
          </p>
          {walletNumber && (
            <p className="mt-2 text-[11px] text-bone/60">
              <span dir="ltr" className="num text-bone/85">{walletNumber}</span>
              {walletName ? ` — ${walletName}` : ""}
            </p>
          )}
          {walletPaid ? (
            <p className="mt-3 text-[11.5px] text-sand">{walletMsg || c.walletConfirmPaid}</p>
          ) : (
            <>
              <p className="mt-2 text-[10.5px] leading-relaxed text-bone/65">
                {c.walletConfirmHint}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="field appearance-none pe-8 sm:w-[170px]"
                  aria-label={c.account}
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id} className="bg-ink">
                      {a.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void confirmWalletTransfer()}
                  disabled={walletBusy || !accountId}
                  className="btn btn-outline min-w-[190px]"
                >
                  <span>{walletBusy ? c.walletConfirming : c.walletConfirmBtn}</span>
                </button>
              </div>
              {walletMsg && (
                <p className="mt-3 text-[11px] text-[#e0a08c]">{walletMsg}</p>
              )}
            </>
          )}
        </div>
      )}

      {payment === "cod" && (
        <div className="mt-6 border-t border-bone/10 pt-5">
          <p className="text-[9px] tracking-[0.2em] text-bone/60 uppercase">
            {c.collectTitle}
          </p>
          {collectedAt ? (
            <p className="mt-3 text-[11.5px] text-sand">
              {c.collectedAt}: {collectedLabel ?? ""} ({collectedAmount} {lang === "ar" ? "ج.م" : "EGP"})
            </p>
          ) : initialStatus === "delivered" ? (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="field appearance-none pe-8 sm:w-[190px]"
                  aria-label={c.account}
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id} className="bg-ink">
                      {a.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={collect}
                  disabled={collecting || !accountId}
                  className="btn btn-outline min-w-[190px]"
                >
                  <span>{collecting ? c.collecting : c.collectBtn}</span>
                </button>
              </div>
              {collectMsg && (
                <p className={`mt-3 text-[11px] ${collectMsg === c.collectedDone ? "text-sand" : "text-[#e0a08c]"}`}>
                  {collectMsg}
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 text-[11px] leading-relaxed text-bone/65">{c.collectHint}</p>
          )}
        </div>
      )}
    </div>
  );
}
