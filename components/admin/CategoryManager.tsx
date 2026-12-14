"use client";

import { useEffect, useState } from "react";
import type { CategoryDef } from "@/lib/data";

const C = {
  ar: {
    title: "الفئات",
    hint: "رتّبها، عدّل أسماءها، اخفي اللي مش عايزه يظهر في المتجر، أو احذف فئة فاضية. الفئة اللي عليها منتجات ما تتحذفش.",
    key: "الاسم الإنجليزي المختصر (للرابط)",
    nameAr: "الاسم بالعربي",
    nameEn: "الاسم بالإنجليزي",
    add: "إضافة فئة",
    save: "حفظ",
    hide: "إخفاء",
    show: "إظهار",
    del: "حذف",
    confirmDel: "حذف الفئة نهائيًا؟",
    yes: "أيوا، احذف",
    no: "لا",
    hasProducts: "عليها منتجات — انقلها الأول",
    invalid: "اكتب الاسمين واسم مختصر إنجليزي صغير من غير مسافات.",
    dup: "الاسم المختصر ده موجود خلاص.",
    products: "منتج",
  },
  en: {
    title: "Categories",
    hint: "Reorder, rename, hide what shouldn't show in the shop, or delete an empty category. Categories with products can't be deleted.",
    key: "Short key (latin, for links)",
    nameAr: "Arabic name",
    nameEn: "English name",
    add: "Add category",
    save: "Save",
    hide: "Hide",
    show: "Show",
    del: "Delete",
    confirmDel: "Delete this category permanently?",
    yes: "Yes, delete",
    no: "No",
    hasProducts: "Has products — move them first",
    invalid: "Both names and a short latin key without spaces are required.",
    dup: "That key already exists.",
    products: "products",
  },
} as const;

type Lang = keyof typeof C;

function slugify(en: string) {
  return en
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 40);
}

const inputCls = "field";
const smallBtn =
  "rounded-full border border-bone/25 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone disabled:opacity-30";

export function CategoryManager({
  lang,
  categories,
  counts,
  saving,
  onSave,
}: {
  lang: Lang;
  categories: CategoryDef[];
  counts: Record<string, number>;
  saving: boolean;
  onSave: (next: CategoryDef[]) => void;
}) {
  const c = C[lang];
  const [rows, setRows] = useState<CategoryDef[]>(categories);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [draft, setDraft] = useState({ key: "", ar: "", en: "" });

  useEffect(() => {
    setRows(categories);
  }, [categories]);

  const patchRow = (key: string, patch: Partial<CategoryDef>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...rows];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setRows(next);
    onSave(next);
  };

  const addCategory = () => {
    const key = slugify(draft.key || draft.en);
    if (!key || !draft.ar.trim() || !draft.en.trim()) {
      setFormError(c.invalid);
      return;
    }
    if (key === "all" || rows.some((r) => r.key === key)) {
      setFormError(c.dup);
      return;
    }
    setFormError("");
    const next = [
      ...rows,
      { key, label: { ar: draft.ar.trim(), en: draft.en.trim() } },
    ];
    setRows(next);
    setDraft({ key: "", ar: "", en: "" });
    onSave(next);
  };

  return (
    <section className="mt-12 border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
      <h2 className="display text-[22px]">{c.title}</h2>
      <p className="mt-2 max-w-2xl text-[11.5px] leading-relaxed text-bone/45">{c.hint}</p>

      <ul className="mt-5 space-y-3">
        {rows.map((r, idx) => {
          const count = counts[r.key] ?? 0;
          return (
            <li key={r.key} className="rounded-[3px] border border-bone/10 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="num rounded-full border border-bone/20 px-2.5 py-1 text-[10px] tabular-nums" dir="ltr">
                  {r.key}
                </span>
                <span className="text-[11px] text-bone/40">
                  {count} {c.products}
                </span>
                {r.hidden && (
                  <span className="rounded-full border border-[#b4543e]/50 px-2.5 py-1 text-[9px] tracking-[0.12em] text-[#e0a08c] uppercase">
                    {c.hide} {c.del === "Delete" ? "" : "— مخفية"}
                  </span>
                )}
                <span className="ms-auto flex gap-1.5">
                  <button type="button" disabled={saving || idx === 0} onClick={() => move(idx, -1)} className={smallBtn} aria-label="↑">↑</button>
                  <button type="button" disabled={saving || idx === rows.length - 1} onClick={() => move(idx, 1)} className={smallBtn} aria-label="↓">↓</button>
                </span>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <input
                  className={inputCls}
                  value={r.label.ar}
                  placeholder={c.nameAr}
                  onChange={(e) =>
                    patchRow(r.key, { label: { ...r.label, ar: e.target.value } })
                  }
                />
                <input
                  className={inputCls}
                  value={r.label.en}
                  placeholder={c.nameEn}
                  dir="ltr"
                  onChange={(e) =>
                    patchRow(r.key, { label: { ...r.label, en: e.target.value } })
                  }
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onSave(rows)}
                  className="btn btn-outline !px-5 !py-2.5"
                >
                  <span>{c.save}</span>
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    const next = rows.map((x) =>
                      x.key === r.key ? { ...x, hidden: !x.hidden } : x
                    );
                    setRows(next);
                    onSave(next);
                  }}
                  className={smallBtn}
                >
                  {r.hidden ? c.show : c.hide}
                </button>
                {confirmKey === r.key ? (
                  <>
                    <span className="text-[11px] text-bone/60">{c.confirmDel}</span>
                    <button
                      type="button"
                      disabled={saving || count > 0}
                      onClick={() => {
                        const next = rows.filter((x) => x.key !== r.key);
                        setRows(next);
                        setConfirmKey(null);
                        onSave(next);
                      }}
                      className="rounded-full border border-[#b4543e]/60 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-[#e0a08c] uppercase"
                    >
                      {c.yes}
                    </button>
                    <button type="button" onClick={() => setConfirmKey(null)} className={smallBtn}>
                      {c.no}
                    </button>
                    {count > 0 && (
                      <span className="text-[11px] text-[#e0a08c]">{c.hasProducts}</span>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmKey(r.key)}
                    className="rounded-full border border-bone/20 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]"
                  >
                    {c.del}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 grid gap-3 border-t border-bone/10 pt-5 sm:grid-cols-3">
        <input
          className={inputCls}
          value={draft.key}
          placeholder={c.key}
          dir="ltr"
          onChange={(e) => setDraft({ ...draft, key: e.target.value })}
        />
        <input
          className={inputCls}
          value={draft.ar}
          placeholder={c.nameAr}
          onChange={(e) => setDraft({ ...draft, ar: e.target.value })}
        />
        <input
          className={inputCls}
          value={draft.en}
          placeholder={c.nameEn}
          dir="ltr"
          onChange={(e) =>
            setDraft({ ...draft, en: e.target.value, key: draft.key || slugify(e.target.value) })
          }
        />
      </div>
      {formError && <p className="mt-2 text-[11px] text-[#e0a08c]">{formError}</p>}
      <button
        type="button"
        disabled={saving}
        onClick={addCategory}
        className="btn btn-outline mt-4 min-w-[170px]"
      >
        <span>+ {c.add}</span>
      </button>
    </section>
  );
}
