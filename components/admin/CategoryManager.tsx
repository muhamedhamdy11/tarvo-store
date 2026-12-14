"use client";

import { useEffect, useRef, useState } from "react";
import type { CategoryDef } from "@/lib/data";

const C = {
  ar: {
    title: "الفئات",
    hint: "الفئات اللي بتظهر للعميل في المتجر عشان يفلتر بيها. غيّر الاسم، أخفي قسم، أو ضيف قسم جديد — والكود الداخلي بيتولّد لوحده.",
    nameAr: "اسم القسم بالعربي",
    nameEn: "الاسم بالإنجليزي (اختياري)",
    nameEnHint: "هيظهر لما العميل يحوّل المتجر لإنجليزي — لو سيبته فاضي هيظهر العربي.",
    add: "إضافة قسم",
    save: "حفظ الاسم",
    hide: "إخفاء من المتجر",
    show: "إظهار في المتجر",
    hiddenBadge: "مخفي",
    del: "حذف القسم",
    confirmDel: "حذف القسم نهائيًا؟",
    yes: "أيوا، احذف",
    no: "لا",
    hasProducts: "عليه منتجات — انقلهم لقسم تاني الأول",
    empty: "اكتب اسم القسم بالعربي الأول.",
    products: "منتج",
    newTitle: "قسم جديد",
    moveUp: "طلّع فوق",
    moveDown: "نزّل تحت",
  },
  en: {
    title: "Categories",
    hint: "The categories customers use to filter the shop. Rename one, hide it, or add a new one — the internal key builds itself.",
    nameAr: "Arabic name",
    nameEn: "English name (optional)",
    nameEnHint: "Shown when the customer switches the shop to English — the Arabic is used if empty.",
    add: "Add category",
    save: "Save name",
    hide: "Hide from shop",
    show: "Show in shop",
    hiddenBadge: "Hidden",
    del: "Delete category",
    confirmDel: "Delete this category permanently?",
    yes: "Yes, delete",
    no: "No",
    hasProducts: "Has products — move them first",
    empty: "Enter the Arabic category name first.",
    products: "products",
    newTitle: "New category",
    moveUp: "Move up",
    moveDown: "Move down",
  },
} as const;

type Lang = keyof typeof C;

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 40);
}

function uniqueKey(base: string, rows: CategoryDef[]) {
  const taken = new Set(rows.map((row) => row.key));
  let key = base && base !== "all" ? base : `cat-${Date.now().toString(36)}`;
  let n = 2;
  while (taken.has(key) || key === "all") {
    key = `${base || "cat"}-${n++}`;
  }
  return key;
}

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
  const [draft, setDraft] = useState({ ar: "", en: "" });
  const lastSaved = useRef(JSON.stringify(categories));

  // Only reset the rows when the server state actually moved. A save in
  // another panel returns fresh arrays — resetting then would silently wipe
  // unsaved renames the user is still typing.
  useEffect(() => {
    const incoming = JSON.stringify(categories);
    if (incoming !== lastSaved.current) {
      lastSaved.current = incoming;
      setRows(categories);
    }
  }, [categories]);

  const save = (next: CategoryDef[]) => {
    lastSaved.current = JSON.stringify(next);
    setRows(next);
    onSave(next);
  };

  // Persist a change built from the last *saved* rows, while the screen
  // keeps its own (possibly unsaved) edits. Without this, moving or hiding
  // one category would silently save half-typed renames in other rows.
  const savedRows = (): CategoryDef[] => JSON.parse(lastSaved.current || "[]");

  const persist = (serverNext: CategoryDef[], uiNext?: CategoryDef[]) => {
    lastSaved.current = JSON.stringify(serverNext);
    setRows(uiNext ?? serverNext);
    onSave(serverNext);
  };

  const patchRow = (key: string, patch: Partial<CategoryDef>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const move = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= rows.length) return;
    const serverNext = savedRows();
    if (j < serverNext.length) [serverNext[idx], serverNext[j]] = [serverNext[j], serverNext[idx]];
    const uiNext = [...rows];
    [uiNext[idx], uiNext[j]] = [uiNext[j], uiNext[idx]];
    persist(serverNext, uiNext);
  };

  const addCategory = () => {
    if (!draft.ar.trim()) {
      setFormError(c.empty);
      return;
    }
    setFormError("");
    const key = uniqueKey(slugify(draft.en), rows);
    const created: CategoryDef = { key, label: { ar: draft.ar.trim(), en: draft.en.trim() } };
    setDraft({ ar: "", en: "" });
    persist([...savedRows(), created], [...rows, created]);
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
                <span className="text-[11px] text-bone/45">
                  {count} {c.products}
                </span>
                {r.hidden && (
                  <span className="rounded-full border border-[#b4543e]/50 px-2.5 py-1 text-[9px] tracking-[0.12em] text-[#e0a08c] uppercase">
                    {c.hiddenBadge}
                  </span>
                )}
                <span className="ms-auto flex gap-1.5">
                  <button
                    type="button"
                    disabled={saving || idx === 0}
                    onClick={() => move(idx, -1)}
                    className={smallBtn}
                    aria-label={c.moveUp}
                    title={c.moveUp}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={saving || idx === rows.length - 1}
                    onClick={() => move(idx, 1)}
                    className={smallBtn}
                    aria-label={c.moveDown}
                    title={c.moveDown}
                  >
                    ↓
                  </button>
                </span>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <input
                  className="field"
                  value={r.label.ar}
                  placeholder={c.nameAr}
                  aria-label={c.nameAr}
                  onChange={(e) => patchRow(r.key, { label: { ...r.label, ar: e.target.value } })}
                />
                <input
                  className="field"
                  value={r.label.en}
                  placeholder={c.nameEn}
                  aria-label={c.nameEn}
                  dir="ltr"
                  onChange={(e) => patchRow(r.key, { label: { ...r.label, en: e.target.value } })}
                />
                <button
                  type="button"
                  disabled={saving || !r.label.ar.trim()}
                  onClick={() => save(rows)}
                  className="btn btn-outline !px-5 !py-2.5"
                >
                  <span>{c.save}</span>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    persist(
                      savedRows().map((x) =>
                        x.key === r.key ? { ...x, hidden: !x.hidden } : x
                      ),
                      rows.map((x) =>
                        x.key === r.key ? { ...x, hidden: !x.hidden } : x
                      )
                    );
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
                        persist(
                          savedRows().filter((x) => x.key !== r.key),
                          rows.filter((x) => x.key !== r.key)
                        );
                        setConfirmKey(null);
                      }}
                      className="rounded-full border border-[#b4543e]/60 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-[#e0a08c] uppercase transition hover:bg-[#b4543e]/15 disabled:opacity-30"
                    >
                      {c.yes}
                    </button>
                    <button type="button" onClick={() => setConfirmKey(null)} className={smallBtn}>
                      {c.no}
                    </button>
                    {count > 0 && <span className="text-[11px] text-[#e0a08c]">{c.hasProducts}</span>}
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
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

      <div className="mt-6 border-t border-bone/10 pt-5">
        <p className="field-label">{c.newTitle}</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            className="field"
            value={draft.ar}
            placeholder={c.nameAr}
            aria-label={c.nameAr}
            onChange={(e) => {
              setFormError("");
              setDraft({ ...draft, ar: e.target.value });
            }}
          />
          <input
            className="field"
            value={draft.en}
            placeholder={c.nameEn}
            aria-label={c.nameEn}
            dir="ltr"
            onChange={(e) => setDraft({ ...draft, en: e.target.value })}
          />
          <button type="button" disabled={saving} onClick={addCategory} className="btn btn-outline !px-5 !py-2.5">
            <span>+ {c.add}</span>
          </button>
        </div>
        <p className="mt-1.5 text-[10px] leading-relaxed text-bone/35">{c.nameEnHint}</p>
        {formError && <p className="mt-2 text-[11px] text-[#e0a08c]">{formError}</p>}
      </div>
    </section>
  );
}
