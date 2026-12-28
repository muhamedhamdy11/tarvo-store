"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/data";
import { cx, formatEGP } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { lowStockEntries } from "@/lib/data";
import { AdminLogout } from "./AdminLogout";
import { NotificationsBell } from "./NotificationsBell";

const C = {
  ar: {
    studio: "الاستوديو — المخزون",
    title: "المخزون",
    subtitle:
      "سجّل كل اللي معاك هنا: اكتب العدد المتاح لكل لون ومقاس، أو لو البضاعة موجودة أصلًا زوّد عليها الكمية اللي وصلت. صفر يعني نفد والمقاس بيقفل في المتجر. الخانة الفاضية تعني «غير متتبع».",
    search: "ابحث باسم المنتج…",
    loading: "جاري تحميل المنتجات…",
    loadError: "تعذّر تحميل المنتجات.",
    saveError: "مقدرناش نحفظ — جرّب تاني.",
    saved: "اتحفظ ✓ في المتجر",
    save: "حفظ مخزون المنتج",
    untracked: "غير متتبع",
    soldOut: "نافد",
    low: "قليل",
    qtyLabel: "المتاح",
    addAmount: "زوّد",
    addAmountPlaceholder: "الكمية",
    addSize: "مقاس جديد",
    addSizeBtn: "ضيف المقاس",
    sizeExists: "المقاس ده موجود أصلًا",
    newColor: "لون جديد",
    colorAr: "اسم اللون بالعربي",
    colorEn: "اسم اللون بالإنجليزي (اختياري)",
    addColorBtn: "ضيف اللون",
    colorNameRequired: "اكتب اسم اللون بالعربي على الأقل.",
    removeColor: "احذف اللون",
    removeConfirm: "أكيد؟ هيتحذف من المنتج وصوره.",
    removeYes: "أيوا احذف",
    no: "لا",
    hiddenBadge: "مخفي",
    editProduct: "تعديل المنتج كامل",
    productsLink: "المنتجات",
    ordersLink: "الأوردرات",
    store: "المتجر",
    signOut: "تسجيل الخروج",
    empty: "لسه مفيش منتجات. ضيف أول منتج من صفحة المنتجات.",
    noMatch: "مفيش منتجات مطابقة لبحثك.",
    totalTracked: (n: number) => `${n} قطعة متتبعة`,
    hint: "«زوّد» بتضيف الكمية على الموجود. اكتبه في خانة العدد لو عايز تعيّن رقم نهائي بدل الزيادة.",
  },
  en: {
    studio: "Studio — Stock",
    title: "Stock",
    subtitle:
      "Register everything you hold here: type the available quantity per colour and size, or add to what's already there when a batch arrives. Zero means sold out and the size closes in the shop. An empty field means untracked.",
    search: "Search by product name…",
    loading: "Loading products…",
    loadError: "Could not load products.",
    saveError: "Couldn't save — try again.",
    saved: "Saved ✓ to the shop",
    save: "Save product stock",
    untracked: "Untracked",
    soldOut: "Sold out",
    low: "Low",
    qtyLabel: "Available",
    addAmount: "Add",
    addAmountPlaceholder: "Qty",
    addSize: "New size",
    addSizeBtn: "Add size",
    sizeExists: "That size already exists",
    newColor: "New colour",
    colorAr: "Colour name (Arabic)",
    colorEn: "Colour name (English, optional)",
    addColorBtn: "Add colour",
    colorNameRequired: "Give the colour an Arabic name at least.",
    removeColor: "Delete colour",
    removeConfirm: "Sure? It removes the colour and its photos.",
    removeYes: "Yes, delete",
    no: "No",
    hiddenBadge: "Hidden",
    editProduct: "Full product edit",
    productsLink: "Products",
    ordersLink: "Orders",
    store: "Store",
    signOut: "Sign out",
    empty: "No products yet. Add the first one from the products page.",
    noMatch: "No products match your search.",
    totalTracked: (n: number) => `${n} tracked pieces`,
    hint: "“Add” increases the current quantity. Type in the quantity field to set an exact final number instead.",
  },
} as const;

function clampQty(v: unknown): number {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.max(0, Math.min(9999, n)) : 0;
}

export function StockManager() {
  const { lang } = useLang();
  const c = C[lang === "en" ? "en" : "ar"];
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [addAmounts, setAddAmounts] = useState<Record<string, string>>({});
  const [newSizes, setNewSizes] = useState<Record<string, string>>({});
  const [colorDrafts, setColorDrafts] = useState<
    Record<string, { ar: string; en: string; hex: string }>
  >({});
  const [notice, setNotice] = useState<Record<string, string>>({});
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/catalog");
        const data = (await res.json()) as { ok?: boolean; products?: Product[] };
        if (!alive) return;
        if (!res.ok || !data.ok || !Array.isArray(data.products)) {
          setError(c.loadError);
          return;
        }
        setProducts(data.products);
      } catch {
        if (alive) setError(c.loadError);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = useMemo(() => {
    const list = products ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.name.ar.includes(query.trim()) ||
        p.name.en.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
    );
  }, [products, query]);

  const patchProduct = (id: string, next: Product) => {
    setProducts((list) => (list ?? []).map((p) => (p.id === id ? next : p)));
    setDirty((d) => ({ ...d, [id]: true }));
  };

  const setStock = (product: Product, colorIdx: number, size: string, raw: string) => {
    const colors = product.colors.map((color, ci) => {
      if (ci !== colorIdx) return color;
      const stock = { ...(color.stock ?? {}) };
      if (raw === "") delete stock[size];
      else stock[size] = clampQty(raw);
      const next = { ...color };
      if (Object.keys(stock).length) next.stock = stock;
      else delete next.stock;
      return next;
    });
    patchProduct(product.id, { ...product, colors });
  };

  const addToStock = (product: Product, colorIdx: number, size: string, key: string) => {
    const amount = clampQty(addAmounts[key] ?? "");
    if (amount <= 0) return;
    const current = product.colors[colorIdx]?.stock?.[size];
    const base = typeof current === "number" ? current : 0;
    setStock(product, colorIdx, size, String(base + amount));
    setAddAmounts((a) => ({ ...a, [key]: "" }));
  };

  const addSize = (product: Product) => {
    const size = (newSizes[product.id] ?? "").trim().slice(0, 12);
    if (!size) return;
    if (product.sizes.some((s) => s.toLowerCase() === size.toLowerCase())) {
      setNotice((n) => ({ ...n, [product.id]: c.sizeExists }));
      return;
    }
    patchProduct(product.id, { ...product, sizes: [...product.sizes, size] });
    setNewSizes((s) => ({ ...s, [product.id]: "" }));
    setNotice((n) => ({ ...n, [product.id]: "" }));
  };

  const addColor = (product: Product) => {
    const draft = colorDrafts[product.id] ?? { ar: "", en: "", hex: "#111111" };
    const ar = draft.ar.trim().slice(0, 60);
    const en = draft.en.trim().slice(0, 60);
    if (!ar && !en) {
      setNotice((n) => ({ ...n, [product.id]: c.colorNameRequired }));
      return;
    }
    patchProduct(product.id, {
      ...product,
      colors: [
        ...product.colors,
        {
          name: { ar: ar || en, en },
          hex: /^#[0-9a-fA-F]{6}$/.test(draft.hex) ? draft.hex : "#111111",
        },
      ],
      colorImages: [...(product.colorImages ?? []), ""],
      colorGalleries: [...(product.colorGalleries ?? []), []],
    });
    setColorDrafts((d) => ({ ...d, [product.id]: { ar: "", en: "", hex: "#111111" } }));
    setNotice((n) => ({ ...n, [product.id]: "" }));
  };

  const removeColor = (product: Product, colorIdx: number) => {
    patchProduct(product.id, {
      ...product,
      colors: product.colors.filter((_, i) => i !== colorIdx),
      ...(product.colorImages
        ? { colorImages: product.colorImages.filter((_, i) => i !== colorIdx) }
        : {}),
      ...(product.colorGalleries
        ? { colorGalleries: product.colorGalleries.filter((_, i) => i !== colorIdx) }
        : {}),
    });
    setConfirmRemove(null);
  };

  const saveProduct = async (product: Product) => {
    if (!products) return;
    setSavingId(product.id);
    setError("");
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        products?: Product[];
      } | null;
      if (!res.ok || !data?.ok || !Array.isArray(data.products)) throw new Error("save failed");
      setProducts(data.products);
      setDirty((d) => ({ ...d, [product.id]: false }));
      setSavedId(product.id);
      window.setTimeout(() => setSavedId((s) => (s === product.id ? null : s)), 2500);
    } catch {
      setError(c.saveError);
    } finally {
      setSavingId(null);
    }
  };

  const totalTracked = (p: Product) =>
    p.colors.reduce(
      (sum, color) =>
        sum + Object.values(color.stock ?? {}).reduce((a, v) => a + (Number(v) || 0), 0),
      0
    );

  // Anything at or below three left, per size and colour, so the studio can see
  // what needs restocking without opening every product.
  const lowStock = (p: Product) => lowStockEntries(p, 3);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-bone/10 pb-6">
        <div>
          <p className="eyebrow">
            <span className="dot-live" />
            {c.studio}
          </p>
          <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)]">{c.title}</h1>
          <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-bone/70">{c.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/catalog"
            className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.productsLink}
          </Link>
          <Link
            href="/admin/orders"
            className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.ordersLink}
          </Link>
          <Link
            href="/"
            className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.store}
          </Link>
          <NotificationsBell lang={lang === "en" ? "en" : "ar"} />
          <AdminLogout label={c.signOut} />
        </div>
      </div>

      {error && (
        <p className="mt-5 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] text-[#e0a08c]">
          {error}
        </p>
      )}

      {products === null && !error && (
        <p className="mt-10 text-[12px] text-bone/65">{c.loading}</p>
      )}

      {products && (
        <>
          <div className="mt-6 max-w-md">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={c.search}
              aria-label={c.search}
              className="field w-full"
            />
          </div>

          {products.length === 0 ? (
            <p className="mt-10 text-[12px] text-bone/65">{c.empty}</p>
          ) : visible.length === 0 ? (
            <p className="mt-10 text-[12px] text-bone/65">{c.noMatch}</p>
          ) : (
            <div className="mt-8 grid gap-5">
              {visible.map((p) => {
                const draft = colorDrafts[p.id] ?? { ar: "", en: "", hex: "#111111" };
                return (
                  <article
                    key={p.id}
                    className="rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4 md:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.image}
                        alt=""
                        className="h-20 w-16 shrink-0 rounded-[2px] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="display text-[17px] leading-tight">
                          {lang === "ar" ? p.name.ar : p.name.en}
                        </p>
                        <p className="mt-0.5 text-[11px] text-bone/65">
                          {lang === "ar" ? p.name.en : p.name.ar} · {p.id} ·{" "}
                          {formatEGP(p.price, lang)}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-[10.5px] text-bone/55">
                          {p.hidden && (
                            <span className="rounded-full border border-bone/25 px-2 py-0.5 text-[9px] tracking-[0.1em] text-bone/60 uppercase">
                              {c.hiddenBadge}
                            </span>
                          )}
                          <span>
                            {c.totalTracked(totalTracked(p))} · {p.sizes.join("، ")}
                            {lowStock(p).length > 0 && (
                              <span className="ms-2 rounded-full border border-sand/40 bg-sand/10 px-2 py-0.5 text-[9.5px] text-sand">
                                {lang === "ar"
                                  ? `${lowStock(p).length} مقاس على وشك النفاد`
                                  : `${lowStock(p).length} low`}
                              </span>
                            )}
                          </span>
                        </p>
                      </div>
                      <Link
                        href="/admin/catalog"
                        className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-bone hover:text-bone"
                      >
                        {c.editProduct}
                      </Link>
                    </div>

                    <div className="mt-5 space-y-5">
                      {p.colors.map((color, ci) => (
                        <div key={ci} className="border-t border-bone/10 pt-4">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="h-4 w-4 shrink-0 rounded-full ring-1 ring-bone/25"
                              style={{ background: color.hex }}
                            />
                            <span className="text-[12.5px] text-bone/85">
                              {lang === "ar" ? color.name.ar || color.name.en : color.name.en || color.name.ar}
                            </span>
                            {confirmRemove === `${p.id}:${ci}` ? (
                              <span className="ms-auto flex flex-wrap items-center gap-2 text-[11px] text-bone/60">
                                <span>{c.removeConfirm}</span>
                                <button
                                  type="button"
                                  onClick={() => removeColor(p, ci)}
                                  className="rounded-full border border-[#b4543e]/60 px-3 py-1 text-[10px] tracking-[0.08em] text-[#e0a08c] uppercase transition hover:bg-[#b4543e]/15"
                                >
                                  {c.removeYes}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemove(null)}
                                  className="rounded-full border border-bone/20 px-3 py-1 text-[10px] tracking-[0.08em] text-bone/70 uppercase transition hover:border-bone"
                                >
                                  {c.no}
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRemove(`${p.id}:${ci}`)}
                                className="ms-auto text-[10px] tracking-[0.08em] text-bone/65 uppercase underline underline-offset-4 transition hover:text-[#e0a08c]"
                              >
                                {c.removeColor}
                              </button>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {p.sizes.map((size) => {
                              const qty = color.stock?.[size];
                              const tracked = typeof qty === "number";
                              const key = `${p.id}:${ci}:${size}`;
                              return (
                                <div
                                  key={size}
                                  className="rounded-[3px] border border-bone/12 bg-bone/[0.02] px-3 py-2.5"
                                >
                                  <div className="flex items-center gap-2">
                                    <span dir="ltr" className="num text-[12px] font-medium text-bone">
                                      {size}
                                    </span>
                                    <span
                                      className={cx(
                                        "text-[9px] tracking-[0.08em] uppercase",
                                        !tracked
                                          ? "text-bone/65"
                                          : qty === 0
                                            ? "text-[#e0a08c]"
                                            : qty <= 3
                                              ? "text-sand"
                                              : "text-bone/70"
                                      )}
                                    >
                                      {!tracked ? c.untracked : qty === 0 ? c.soldOut : qty <= 3 ? c.low : c.qtyLabel}
                                    </span>
                                  </div>
                                  <div className="mt-2 flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      aria-label={`${size} −1`}
                                      onClick={() =>
                                        setStock(p, ci, size, String(Math.max(0, (qty ?? 0) - 1)))
                                      }
                                      className="grid h-8 w-8 place-items-center rounded-full border border-bone/20 text-[14px] text-bone/70 transition hover:border-bone hover:text-bone"
                                    >
                                      −
                                    </button>
                                    <input
                                      type="number"
                                      min={0}
                                      max={9999}
                                      step={1}
                                      inputMode="numeric"
                                      dir="ltr"
                                      aria-label={`${c.qtyLabel}: ${size}`}
                                      placeholder="—"
                                      value={qty ?? ""}
                                      onChange={(e) => setStock(p, ci, size, e.target.value)}
                                      className="num h-8 w-16 rounded-[2px] border border-bone/15 bg-transparent px-2 text-center text-[13px] tabular-nums text-bone focus:border-sand focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      aria-label={`${size} +1`}
                                      onClick={() =>
                                        setStock(p, ci, size, String(Math.min(9999, (qty ?? 0) + 1)))
                                      }
                                      className="grid h-8 w-8 place-items-center rounded-full border border-bone/20 text-[14px] text-bone/70 transition hover:border-bone hover:text-bone"
                                    >
                                      +
                                    </button>
                                  </div>
                                  <div className="mt-2 flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      min={1}
                                      max={9999}
                                      step={1}
                                      inputMode="numeric"
                                      dir="ltr"
                                      aria-label={`${c.addAmount}: ${size}`}
                                      placeholder={c.addAmountPlaceholder}
                                      value={addAmounts[key] ?? ""}
                                      onChange={(e) =>
                                        setAddAmounts((a) => ({ ...a, [key]: e.target.value }))
                                      }
                                      className="num h-7 w-14 rounded-[2px] border border-bone/15 bg-transparent px-1.5 text-center text-[11.5px] tabular-nums text-bone/80 focus:border-sand focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => addToStock(p, ci, size, key)}
                                      className="h-7 rounded-full border border-sand/40 px-2.5 text-[9.5px] tracking-[0.06em] text-sand uppercase transition hover:border-sand"
                                    >
                                      {c.addAmount}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 grid gap-4 border-t border-bone/10 pt-4 md:grid-cols-2">
                      <div>
                        <p className="field-label">{c.addSize}</p>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            dir="ltr"
                            value={newSizes[p.id] ?? ""}
                            onChange={(e) =>
                              setNewSizes((s) => ({ ...s, [p.id]: e.target.value }))
                            }
                            placeholder="XXL / 38"
                            className="field !w-32 text-left"
                          />
                          <button
                            type="button"
                            onClick={() => addSize(p)}
                            className="mt-1 rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
                          >
                            {c.addSizeBtn}
                          </button>
                        </div>
                      </div>
                      <div>
                        <p className="field-label">{c.newColor}</p>
                        <div className="flex flex-wrap items-end gap-2">
                          <input
                            type="text"
                            value={draft.ar}
                            onChange={(e) =>
                              setColorDrafts((d) => ({
                                ...d,
                                [p.id]: { ...draft, ar: e.target.value },
                              }))
                            }
                            placeholder={c.colorAr}
                            className="field min-w-[130px] flex-1"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={draft.en}
                            onChange={(e) =>
                              setColorDrafts((d) => ({
                                ...d,
                                [p.id]: { ...draft, en: e.target.value },
                              }))
                            }
                            placeholder={c.colorEn}
                            className="field min-w-[130px] flex-1 text-left"
                          />
                          <input
                            type="color"
                            aria-label={c.newColor}
                            value={draft.hex}
                            onChange={(e) =>
                              setColorDrafts((d) => ({
                                ...d,
                                [p.id]: { ...draft, hex: e.target.value },
                              }))
                            }
                            className="field h-[44px] w-16 shrink-0 cursor-pointer p-1"
                          />
                          <button
                            type="button"
                            onClick={() => addColor(p)}
                            className="rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
                          >
                            {c.addColorBtn}
                          </button>
                        </div>
                      </div>
                    </div>

                    {notice[p.id] && (
                      <p className="mt-3 text-[11px] text-[#e0a08c]">{notice[p.id]}</p>
                    )}
                    <p className="mt-3 text-[10.5px] leading-relaxed text-bone/65">{c.hint}</p>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={savingId === p.id}
                        onClick={() => void saveProduct(p)}
                        className={cx(
                          "btn btn-bone !px-5 !py-2.5",
                          savingId === p.id && "opacity-50"
                        )}
                      >
                        <span>{savedId === p.id ? c.saved : c.save}</span>
                      </button>
                      {dirty[p.id] && savedId !== p.id && (
                        <span className="h-2 w-2 rounded-full bg-sand" aria-hidden="true" />
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}
