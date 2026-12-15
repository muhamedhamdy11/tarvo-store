"use client";

import { useEffect, useRef, useState } from "react";
import type { PromoDef } from "@/lib/data";
import { cx } from "@/lib/format";

const C = {
  ar: {
    title: "أكواد الخصم",
    hint: "الكود هو اللي العميل بيكتبه في السلة عشان ياخد خصم. اختار نوع الخصم وقيمته — والشروط اختيارية. أي تعديل بيتحفظ لوحده.",
    noCodes: "مفيش أكواد خصم لسه. اكتب أول كود تحت.",
    codeLabel: "الكود اللي العميل بيكتبه",
    codeHint: "حروف إنجليزي وأرقام من غير مسافات — زي TARVO10",
    percent: "نسبة الخصم",
    percentInvalid: "النسبة من ١ لـ ٩٠.",
    kind: "نوع الخصم",
    kindPercent: "نسبة %",
    kindAmount: "مبلغ ثابت",
    amount: "قيمة الخصم (ج.م)",
    amountInvalid: "المبلغ من ١ لـ ١٠٠٠٠٠.",
    offAmount: "خصم {a} ج.م",
    egp: "ج.م",
    off: "خصم {p}%",
    minItemsApplied: "لو الطلب {n} قطع أو أكتر",
    expiresUntil: "لحد {date}",
    maxUsesApplied: "لأول {n} عميل",
    used: "اتستخدم {n} مرة",
    active: "شغّال",
    paused: "متوقف",
    expired: "انتهى",
    usedUp: "خلص استخداماته",
    pause: "إيقاف",
    resume: "تشغيل",
    del: "حذف",
    confirmDel: "تحذف الكود؟ العميل مش هيقدر يستخدمه تاني.",
    yes: "أيوا، احذفه",
    no: "لا، سيبه",
    advanced: "شروط إضافية (اختياري)",
    minItems: "أقل عدد قطع",
    noMin: "من غير حد",
    expires: "ينتهي في",
    noExpiry: "من غير تاريخ",
    maxUses: "أقصى عدد استخدامات",
    noMax: "من غير حد",
    addTitle: "كود جديد",
    add: "إضافة الكود",
    suggest: "اقترح كود",
    invalid: "اكتب كود ٣ حروف على الأقل، وحدّد قيمة خصم صحيحة.",
    dup: "الكود ده موجود خلاص — جرّب غيره.",
    copied: "اتنسخ ✓",
    copy: "انسخ الكود",
    savedLive: "بيتحفظ لوحده",
    addHint: "الكود اللي هتقوله للعميل في السوشيال أو الواتساب.",
  },
  en: {
    title: "Discount codes",
    hint: "The code is what the customer types in the cart to get a discount. Pick the discount type and value — conditions are optional. Every change saves itself.",
    noCodes: "No discount codes yet. Create the first one below.",
    codeLabel: "The code the customer types",
    codeHint: "Latin letters and numbers, no spaces — like TARVO10",
    percent: "Discount",
    percentInvalid: "The percentage must be 1 to 90.",
    kind: "Discount type",
    kindPercent: "Percentage %",
    kindAmount: "Fixed amount",
    amount: "Discount amount (EGP)",
    amountInvalid: "Amount must be 1 to 100,000.",
    offAmount: "{a} EGP off",
    egp: "EGP",
    off: "{p}% off",
    minItemsApplied: "on orders of {n}+ items",
    expiresUntil: "until {date}",
    maxUsesApplied: "for the first {n} customers",
    used: "Used {n} times",
    active: "Active",
    paused: "Paused",
    expired: "Expired",
    usedUp: "All uses taken",
    pause: "Pause",
    resume: "Resume",
    del: "Delete",
    confirmDel: "Delete this code? Customers won't be able to use it again.",
    yes: "Yes, delete",
    no: "No, keep it",
    advanced: "Extra conditions (optional)",
    minItems: "Minimum items",
    noMin: "No minimum",
    expires: "Expires on",
    noExpiry: "No end date",
    maxUses: "Maximum uses",
    noMax: "No limit",
    addTitle: "New code",
    add: "Add code",
    suggest: "Suggest a code",
    invalid: "Enter a code of at least 3 characters and a valid discount value.",
    dup: "That code already exists — try another.",
    copied: "Copied ✓",
    copy: "Copy code",
    savedLive: "Saves itself",
    addHint: "The code you'll tell customers on social or WhatsApp.",
  },
} as const;

type Copy = { readonly [K in keyof (typeof C)["ar"]]: string };
type Lang = keyof typeof C;

const smallBtn =
  "rounded-full border border-bone/20 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/65 uppercase transition hover:border-bone hover:text-bone disabled:opacity-30";

function numOrUndef(v: string) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
}

function isExpired(p: PromoDef) {
  return Boolean(p.expiresAt && Date.parse(p.expiresAt) < Date.now());
}

function isUsedUp(p: PromoDef) {
  return Boolean(p.maxUses && (p.usedCount ?? 0) >= p.maxUses);
}

function describe(p: PromoDef, c: Copy) {
  return [
    p.amount
      ? c.offAmount.replace("{a}", String(p.amount))
      : c.off.replace("{p}", String(p.percent ?? 0)),
    p.minItems ? c.minItemsApplied.replace("{n}", String(p.minItems)) : "",
    p.expiresAt ? c.expiresUntil.replace("{date}", p.expiresAt.slice(0, 10)) : "",
    p.maxUses ? c.maxUsesApplied.replace("{n}", String(p.maxUses)) : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

function suggestCode(value: string, rows: PromoDef[]) {
  const n = Math.round(Number(value));
  const base = n >= 1 && n <= 90 ? `TARVO${n}` : "TARVO";
  let code = base;
  let i = 2;
  while (rows.some((r) => r.code === code)) code = `${base}-${i++}`;
  return code;
}

export function PromoManager({
  lang,
  promos,
  saving,
  onSave,
}: {
  lang: Lang;
  promos: PromoDef[];
  saving: boolean;
  onSave: (next: PromoDef[]) => void;
}) {
  const c = C[lang];
  const [rows, setRows] = useState<PromoDef[]>(promos);
  const [confirmCode, setConfirmCode] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ code: string; value: string; kind: "percent" | "amount" }>({ code: "", value: "", kind: "percent" });
  const lastSaved = useRef(JSON.stringify(promos));

  // Same guard as CategoryManager: only reset rows when the server promos
  // actually changed, so an unrelated save can't wipe edits still being typed.
  useEffect(() => {
    const incoming = JSON.stringify(promos);
    if (incoming !== lastSaved.current) {
      lastSaved.current = incoming;
      setRows(promos);
    }
  }, [promos]);

  const save = (next: PromoDef[]) => {
    lastSaved.current = JSON.stringify(next);
    setRows(next);
    onSave(next);
  };

  // Same idea as CategoryManager: pause/delete/add must persist based on
  // the last saved promos, never on screen edits that are still unsaved
  // (an invalid percent being typed must not ride along and get clamped).
  const savedRows = (): PromoDef[] => JSON.parse(lastSaved.current || "[]");

  const persist = (serverNext: PromoDef[], uiNext?: PromoDef[]) => {
    lastSaved.current = JSON.stringify(serverNext);
    setRows(uiNext ?? serverNext);
    onSave(serverNext);
  };

  const patchRow = (code: string, patch: Partial<PromoDef>) =>
    setRows((rs) => rs.map((r) => (r.code === code ? { ...r, ...patch } : r)));

  const commitRow = (p: PromoDef) => {
    if (p.amount) {
      if (!(p.amount >= 1 && p.amount <= 100000)) {
        setRowError((prev) => ({ ...prev, [p.code]: c.amountInvalid }));
        return;
      }
    } else if (!((p.percent ?? 0) >= 1 && (p.percent ?? 0) <= 90)) {
      setRowError((prev) => ({ ...prev, [p.code]: c.percentInvalid }));
      return;
    }
    setRowError((prev) => {
      if (!(p.code in prev)) return prev;
      const next = { ...prev };
      delete next[p.code];
      return next;
    });
    if (JSON.stringify(rows) !== lastSaved.current) save(rows);
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      window.setTimeout(() => setCopied((prev) => (prev === code ? null : prev)), 1600);
    } catch {
      /* clipboard blocked — the code is visible on screen anyway */
    }
  };

  const switchKind = (p: PromoDef, kind: "percent" | "amount") => {
    const patch = (x: PromoDef): PromoDef =>
      x.code !== p.code
        ? x
        : kind === "amount"
          ? { ...x, amount: x.amount ?? 100, percent: undefined }
          : { ...x, percent: x.percent ?? 10, amount: undefined };
    persist(savedRows().map(patch), rows.map(patch));
  };

  const addPromo = () => {
    const code = draft.code.trim().toUpperCase();
    const value = Math.round(Number(draft.value));
    const okValue =
      draft.kind === "amount"
        ? value >= 1 && value <= 100000
        : value >= 1 && value <= 90;
    if (!/^[A-Z0-9][A-Z0-9_-]{2,23}$/.test(code) || !okValue) {
      setFormError(c.invalid);
      return;
    }
    if (rows.some((r) => r.code === code)) {
      setFormError(c.dup);
      return;
    }
    setFormError("");
    const created: PromoDef =
      draft.kind === "amount"
        ? { code, amount: value, active: true }
        : { code, percent: value, active: true };
    persist([...savedRows(), created], [...rows, created]);
    setDraft({ code: "", value: "", kind: "percent" });
  };

  return (
    <section className="mt-12 border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="display text-[22px]">{c.title}</h2>
          <p className="mt-2 max-w-2xl text-[11.5px] leading-relaxed text-bone/70">{c.hint}</p>
        </div>
        <span className="rounded-full border border-bone/15 px-3 py-1.5 text-[9px] tracking-[0.1em] text-bone/60 uppercase">
          {c.savedLive}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 text-[12px] text-bone/65">{c.noCodes}</p>
      ) : (
        <ul className="mt-5 grid gap-3">
          {rows.map((p) => {
            const dead = isExpired(p) || isUsedUp(p);
            const status = !p.active ? c.paused : isUsedUp(p) ? c.usedUp : isExpired(p) ? c.expired : c.active;
            return (
              <li
                key={p.code}
                className={cx(
                  "rounded-[3px] border border-bone/12 bg-[#08080a] p-4",
                  (dead || !p.active) && "opacity-70"
                )}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="num rounded-full border border-sand/40 px-3 py-1 text-[12px] font-semibold tracking-[0.08em] text-sand"
                    dir="ltr"
                  >
                    {p.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyCode(p.code)}
                    className={smallBtn}
                    aria-label={c.copy}
                  >
                    {copied === p.code ? c.copied : c.copy}
                  </button>
                  <span
                    className={cx(
                      "ms-auto rounded-full border px-3 py-1 text-[9px] tracking-[0.1em] uppercase",
                      p.active && !dead
                        ? "border-sand/50 text-sand"
                        : "border-bone/20 text-bone/70"
                    )}
                  >
                    {status}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-3">
                  <div className="block">
                    <span className="field-label">{c.kind}</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => switchKind(p, "percent")}
                        className={cx(smallBtn, !p.amount && "border-sand/50 text-sand")}
                      >
                        {c.kindPercent}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => switchKind(p, "amount")}
                        className={cx(smallBtn, Boolean(p.amount) && "border-sand/50 text-sand")}
                      >
                        {c.kindAmount}
                      </button>
                    </div>
                  </div>
                  <label className="block w-28">
                    <span className="field-label">{p.amount ? c.amount : c.percent}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={p.amount ? 100000 : 90}
                        dir="ltr"
                        value={p.amount ?? p.percent ?? ""}
                        aria-label={p.amount ? c.amount : c.percent}
                        className={cx("field num !text-[17px] tabular-nums", rowError[p.code] && "!border-[#b4543e]")}
                        onChange={(e) => {
                          setRowError((prev) => {
                            if (!(p.code in prev)) return prev;
                            const next = { ...prev };
                            delete next[p.code];
                            return next;
                          });
                          const v = Number(e.target.value) || 0;
                          patchRow(p.code, p.amount ? { amount: v } : { percent: v });
                        }}
                        onBlur={() => commitRow(rows.find((r) => r.code === p.code) ?? p)}
                      />
                      <span className="text-[13px] text-bone/65">{p.amount ? c.egp : "%"}</span>
                    </div>
                  </label>
                  <p className="min-w-0 flex-1 pb-2 text-[11.5px] leading-relaxed text-bone/55">
                    {describe(p, c)}
                    {(p.usedCount ?? 0) > 0 && (
                      <span className="ms-1 text-bone/55">{c.used.replace("{n}", String(p.usedCount))}</span>
                    )}
                  </p>
                </div>
                {rowError[p.code] && (
                  <p className="mt-2 text-[10.5px] text-[#e0a08c]">{rowError[p.code]}</p>
                )}

                <details className="mt-3">
                  <summary className="cursor-pointer list-none text-[9.5px] tracking-[0.1em] text-bone/60 uppercase transition hover:text-bone/60">
                    {c.advanced}
                  </summary>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="block">
                      <span className="field-label">{c.minItems}</span>
                      <input
                        type="number"
                        min={0}
                        dir="ltr"
                        value={p.minItems ?? ""}
                        placeholder={c.noMin}
                        className="field"
                        onChange={(e) => patchRow(p.code, { minItems: numOrUndef(e.target.value) })}
                        onBlur={() => commitRow(rows.find((r) => r.code === p.code) ?? p)}
                      />
                    </label>
                    <label className="block">
                      <span className="field-label">{c.expires}</span>
                      <input
                        type="date"
                        dir="ltr"
                        value={p.expiresAt ? p.expiresAt.slice(0, 10) : ""}
                        className="field"
                        onChange={(e) =>
                          patchRow(p.code, {
                            expiresAt: e.target.value
                              ? new Date(`${e.target.value}T23:59:59`).toISOString()
                              : undefined,
                          })
                        }
                        onBlur={() => commitRow(rows.find((r) => r.code === p.code) ?? p)}
                      />
                    </label>
                    <label className="block">
                      <span className="field-label">{c.maxUses}</span>
                      <input
                        type="number"
                        min={0}
                        dir="ltr"
                        value={p.maxUses ?? ""}
                        placeholder={c.noMax}
                        className="field"
                        onChange={(e) => patchRow(p.code, { maxUses: numOrUndef(e.target.value) })}
                        onBlur={() => commitRow(rows.find((r) => r.code === p.code) ?? p)}
                      />
                    </label>
                  </div>
                </details>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      persist(
                        savedRows().map((x) =>
                          x.code === p.code ? { ...x, active: !x.active } : x
                        ),
                        rows.map((x) =>
                          x.code === p.code ? { ...x, active: !x.active } : x
                        )
                      )
                    }
                    className={cx(smallBtn, p.active && "border-sand/50 text-sand")}
                  >
                    {p.active ? c.pause : c.resume}
                  </button>
                  {confirmCode === p.code ? (
                    <>
                      <span className="text-[10.5px] text-bone/55">{c.confirmDel}</span>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          persist(
                            savedRows().filter((x) => x.code !== p.code),
                            rows.filter((x) => x.code !== p.code)
                          );
                          setConfirmCode(null);
                        }}
                        className="rounded-full border border-[#b4543e]/60 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-[#e0a08c] uppercase transition hover:bg-[#b4543e]/15"
                      >
                        {c.yes}
                      </button>
                      <button type="button" onClick={() => setConfirmCode(null)} className={smallBtn}>
                        {c.no}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmCode(p.code)}
                      className="rounded-full border border-bone/15 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/50 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]"
                    >
                      {c.del}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-6 border-t border-bone/10 pt-5">
        <p className="field-label">{c.addTitle}</p>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="field-label !mb-0">{c.kind}</span>
          {(["percent", "amount"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setDraft({ ...draft, kind: k })}
              className={cx(smallBtn, draft.kind === k && "border-sand/50 text-sand")}
            >
              {k === "percent" ? c.kindPercent : c.kindAmount}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-[1.4fr_0.7fr_auto]">
          <label className="block">
            <span className="sr-only">{c.codeLabel}</span>
            <input
              className={cx("field", formError && "!border-[#b4543e]")}
              value={draft.code}
              placeholder={c.codeLabel}
              aria-label={c.codeLabel}
              dir="ltr"
              onChange={(e) => {
                setFormError("");
                setDraft({ ...draft, code: e.target.value.toUpperCase().replace(/\s+/g, "") });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addPromo();
                }
              }}
            />
          </label>
          <label className="block">
            <span className="sr-only">{draft.kind === "amount" ? c.amount : c.percent}</span>
            <div className="flex items-center gap-2">
              <input
                className="field num"
                value={draft.value}
                placeholder={draft.kind === "amount" ? c.amount : c.percent}
                aria-label={draft.kind === "amount" ? c.amount : c.percent}
                dir="ltr"
                type="number"
                min={1}
                max={draft.kind === "amount" ? 100000 : 90}
                onChange={(e) => {
                  setFormError("");
                  setDraft({ ...draft, value: e.target.value });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addPromo();
                  }
                }}
              />
              <span className="text-[13px] text-bone/65">{draft.kind === "amount" ? c.egp : "%"}</span>
            </div>
          </label>
          <button type="button" disabled={saving} onClick={addPromo} className="btn btn-bone">
            <span>+ {c.add}</span>
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setFormError("");
              setDraft({ ...draft, code: suggestCode(draft.value, rows) });
            }}
            className="rounded-full border border-bone/20 px-3.5 py-1.5 text-[9px] tracking-[0.1em] text-bone/50 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.suggest}
          </button>
          <p className="text-[10px] leading-relaxed text-bone/60">{c.addHint}</p>
        </div>
        {formError && <p className="mt-2 text-[11px] text-[#e0a08c]">{formError}</p>}
      </div>
    </section>
  );
}
