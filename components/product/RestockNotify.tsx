"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/data";
import { useLang } from "@/lib/i18n";
import { loadDetails } from "@/lib/checkout-storage";

export function RestockNotify({
  product,
  extraSizes,
}: {
  product: Product;
  extraSizes?: string[];
}) {
  const { t, lang } = useLang();
  const soldOut = [...new Set([...(product.soldOutSizes ?? []), ...(extraSizes ?? [])])];
  const [size, setSize] = useState(soldOut[0] ?? "");
  const [contact, setContact] = useState("");
  // Saved details load after mount only — reading localStorage in the
  // initializer renders differently on server vs client (hydration #418).
  useEffect(() => {
    const saved = loadDetails();
    if (saved?.phone || saved?.email) setContact(saved.phone || saved.email || "");
  }, []);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);

  if (soldOut.length === 0) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !size || !contact.trim()) return;
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/restock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          size,
          contact: contact.trim(),
          lang,
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !data?.ok) {
        setError(true);
      } else {
        setDone(true);
      }
    } catch {
      setError(true);
    }
    setBusy(false);
  };

  return (
    <div className="mt-5 rounded-[3px] border border-bone/12 bg-bone/[0.02] p-4">
      <p className="text-[11px] font-medium text-bone/80">{t("product.notifyTitle")}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-bone/70">{t("product.notifyText")}</p>
      {done ? (
        <p className="mt-3 text-[11.5px] text-sand">{t("product.notifyDone")}</p>
      ) : (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <select
            className="field sm:w-[130px]"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            aria-label={t("product.size")}
          >
            {soldOut.map((s) => (
              <option key={s} value={s} className="bg-ink">
                {s}
              </option>
            ))}
          </select>
          <input
            className="field flex-1"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder={lang === "ar" ? "موبايل أو إيميل" : "Mobile or email"}
            dir="ltr"
            autoComplete="email"
          />
          <button type="submit" disabled={busy} className="btn btn-outline shrink-0">
            <span>{busy ? t("product.notifySending") : t("product.notifyBtn")}</span>
          </button>
        </form>
      )}
      {error && !done && (
        <p className="mt-2 text-[11px] text-[#e0a08c]">{t("product.notifyError")}</p>
      )}
    </div>
  );
}
