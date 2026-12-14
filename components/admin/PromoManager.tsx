"use client";

import { useEffect, useState } from "react";
import type { PromoDef } from "@/lib/data";

const C = {
  ar: {
    title: "العروض والخصومات",
    hint: "أنشئ أكواد خصم، عدّل نسبتها، حدّد حدًا أدنى لعدد القطع أو تاريخ انتهاء أو أقصى مرات استخدام، ووقّف أي كود مؤقتًا. بتشتغل فورًا في السلة وإتمام الشراء.",
    code: "الكود",
    percent: "الخصم %",
    minItems: "أقل قطع (٠ = من غير حد)",
    expires: "ينتهي في",
    maxUses: "أقصى مرات استخدام (٠ = من غير حد)",
    used: "اتستخدّم",
    active: "شغّال",
    paused: "متوقف",
    save: "حفظ",
    del: "حذف",
    confirmDel: "حذف الكود نهائيًا؟",
    yes: "أيوا، احذف",
    no: "لا",
    add: "إضافة كود",
    invalid: "اكتب كود (٣ حروف على الأقل) ونسبة خصم من ١ لـ ٩٠.",
    dup: "الكود ده موجود خلاص.",
    never: "بدون انتهاء",
  },
  en: {
    title: "Offers & discount codes",
    hint: "Create promo codes, edit their percentage, set a minimum item count, expiry date or max uses, and pause any code. Live in the cart and checkout instantly.",
    code: "Code",
    percent: "Discount %",
    minItems: "Min items (0 = none)",
    expires: "Expires on",
    maxUses: "Max uses (0 = unlimited)",
    used: "used",
    active: "Active",
    paused: "Paused",
    save: "Save",
    del: "Delete",
    confirmDel: "Delete this code permanently?",
    yes: "Yes, delete",
    no: "No",
    add: "Add code",
    invalid: "Code (at least 3 characters) and a percent between 1 and 90 are required.",
    dup: "That code already exists.",
    never: "No expiry",
  },
} as const;

type Lang = keyof typeof C;

const inputCls = "field";
const smallBtn =
  "rounded-full border border-bone/25 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone disabled:opacity-30";

function numOrUndef(v: string) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : undefined;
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
  const [formError, setFormError] = useState("");
  const [draft, setDraft] = useState({ code: "", percent: "", minItems: "" });

  useEffect(() => {
    setRows(promos);
  }, [promos]);

  const patchRow = (code: string, patch: Partial<PromoDef>) =>
    setRows((rs) => rs.map((r) => (r.code === code ? { ...r, ...patch } : r)));

  const addPromo = () => {
    const code = draft.code.trim().toUpperCase();
    const percent = Math.round(Number(draft.percent));
    if (!/^[A-Z0-9][A-Z0-9_-]{2,23}$/.test(code) || !(percent >= 1 && percent <= 90)) {
      setFormError(c.invalid);
      return;
    }
    if (rows.some((r) => r.code === code)) {
      setFormError(c.dup);
      return;
    }
    setFormError("");
    const next = [
      ...rows,
      { code, percent, minItems: numOrUndef(draft.minItems), active: true },
    ];
    setRows(next);
    setDraft({ code: "", percent: "", minItems: "" });
    onSave(next);
  };

  return (
    <section className="mt-12 border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
      <h2 className="display text-[22px]">{c.title}</h2>
      <p className="mt-2 max-w-2xl text-[11.5px] leading-relaxed text-bone/45">{c.hint}</p>

      <ul className="mt-5 space-y-3">
        {rows.map((p) => (
          <li key={p.code} className="rounded-[3px] border border-bone/10 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="num rounded-full border border-sand/40 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-sand" dir="ltr">
                {p.code}
              </span>
              <span className="text-[11px] text-bone/40">
                {p.usedCount ?? 0} {c.used}
                {p.maxUses ? ` / ${p.maxUses}` : ""}
                {p.expiresAt ? ` · ${p.expiresAt.slice(0, 10)}` : ` · ${c.never}`}
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  const next = rows.map((x) =>
                    x.code === p.code ? { ...x, active: !x.active } : x
                  );
                  setRows(next);
                  onSave(next);
                }}
                className={`ms-auto ${smallBtn} ${p.active ? "border-sand/50 text-sand" : ""}`}
              >
                {p.active ? c.active : c.paused}
              </button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <label className="block">
                <span className="field-label">{c.percent}</span>
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  max={90}
                  dir="ltr"
                  value={p.percent}
                  onChange={(e) =>
                    patchRow(p.code, { percent: Number(e.target.value) || 0 })
                  }
                />
              </label>
              <label className="block">
                <span className="field-label">{c.minItems}</span>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  dir="ltr"
                  value={p.minItems ?? ""}
                  placeholder="0"
                  onChange={(e) =>
                    patchRow(p.code, { minItems: numOrUndef(e.target.value) })
                  }
                />
              </label>
              <label className="block">
                <span className="field-label">{c.expires}</span>
                <input
                  className={inputCls}
                  type="date"
                  dir="ltr"
                  value={p.expiresAt ? p.expiresAt.slice(0, 10) : ""}
                  onChange={(e) =>
                    patchRow(p.code, {
                      expiresAt: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="field-label">{c.maxUses}</span>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  dir="ltr"
                  value={p.maxUses ?? ""}
                  placeholder="0"
                  onChange={(e) =>
                    patchRow(p.code, { maxUses: numOrUndef(e.target.value) })
                  }
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => onSave(rows)}
                className="btn btn-outline !px-5 !py-2.5"
              >
                <span>{c.save}</span>
              </button>
              {confirmCode === p.code ? (
                <>
                  <span className="text-[11px] text-bone/60">{c.confirmDel}</span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      const next = rows.filter((x) => x.code !== p.code);
                      setRows(next);
                      setConfirmCode(null);
                      onSave(next);
                    }}
                    className="rounded-full border border-[#b4543e]/60 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-[#e0a08c] uppercase"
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
                  onClick={() => setConfirmCode(p.code)}
                  className="rounded-full border border-bone/20 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]"
                >
                  {c.del}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-3 border-t border-bone/10 pt-5 sm:grid-cols-3">
        <input
          className={inputCls}
          value={draft.code}
          placeholder={c.code}
          dir="ltr"
          onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
        />
        <input
          className={inputCls}
          value={draft.percent}
          placeholder={c.percent}
          dir="ltr"
          type="number"
          min={1}
          max={90}
          onChange={(e) => setDraft({ ...draft, percent: e.target.value })}
        />
        <input
          className={inputCls}
          value={draft.minItems}
          placeholder={c.minItems}
          dir="ltr"
          type="number"
          min={0}
          onChange={(e) => setDraft({ ...draft, minItems: e.target.value })}
        />
      </div>
      {formError && <p className="mt-2 text-[11px] text-[#e0a08c]">{formError}</p>}
      <button
        type="button"
        disabled={saving}
        onClick={addPromo}
        className="btn btn-outline mt-4 min-w-[170px]"
      >
        <span>+ {c.add}</span>
      </button>
    </section>
  );
}
