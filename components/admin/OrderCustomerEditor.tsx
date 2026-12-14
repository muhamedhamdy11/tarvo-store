"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import type { OrderCustomer } from "@/lib/orders/types";

export function OrderCustomerEditor({
  orderId,
  initialCustomer,
  initialNote,
  lang,
}: {
  orderId: string;
  initialCustomer: OrderCustomer;
  initialNote: string;
  lang: AdminLang;
}) {
  const c = ADMIN_COPY[lang];
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<OrderCustomer>(initialCustomer);
  const [note, setNote] = useState(initialNote);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setDone(false);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer: draft, note }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !data?.ok) {
        setError(c.customerInvalid);
      } else {
        setDone(true);
        setOpen(false);
        router.refresh();
      }
    } catch {
      setError(c.customerInvalid);
    }
    setBusy(false);
  };

  const set = (key: keyof OrderCustomer) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  return (
    <div className="border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[9px] tracking-[0.2em] text-bone/35 uppercase">
          {c.editCustomer}
        </p>
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setError("");
          }}
          className="text-[10px] tracking-[0.14em] text-bone/60 uppercase underline underline-offset-4 transition hover:text-bone"
        >
          {open ? c.cancel : c.edit}
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-bone/40">
        {c.editCustomerHint}
      </p>
      {done && <p className="mt-2 text-[11px] text-sand">{c.customerSaved}</p>}
      {open && (
        <form onSubmit={save} className="mt-4 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">{c.firstName}</span>
              <input className="field" value={draft.first} required onChange={set("first")} />
            </label>
            <label className="block">
              <span className="field-label">{c.lastName}</span>
              <input className="field" value={draft.last} required onChange={set("last")} />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">{c.phone}</span>
              <input className="field" value={draft.phone} required dir="ltr" onChange={set("phone")} />
            </label>
            <label className="block">
              <span className="field-label">{c.customerEmail}</span>
              <input className="field" value={draft.email} required dir="ltr" type="email" onChange={set("email")} />
            </label>
          </div>
          <label className="block">
            <span className="field-label">{c.address}</span>
            <input className="field" value={draft.address} required onChange={set("address")} />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="field-label">{c.city}</span>
              <input className="field" value={draft.city} required onChange={set("city")} />
            </label>
            <label className="block">
              <span className="field-label">{c.governorate}</span>
              <input className="field" value={draft.governorate} required onChange={set("governorate")} />
            </label>
            <label className="block">
              <span className="field-label">{c.postal}</span>
              <input className="field" value={draft.postal} dir="ltr" onChange={set("postal")} />
            </label>
          </div>
          <label className="block">
            <span className="field-label">{c.note}</span>
            <input className="field" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {error && <p className="text-[11px] text-[#e0a08c]">{error}</p>}
          <button type="submit" disabled={busy} className="btn btn-outline min-w-[170px] justify-self-start">
            <span>{busy ? c.saving : c.saveCustomer}</span>
          </button>
        </form>
      )}
    </div>
  );
}
