"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { CategoryDef, Product, PromoDef } from "@/lib/data";
import { lowStockEntries } from "@/lib/data";
import { CategoryManager } from "./CategoryManager";
import { ProductEditor } from "./ProductEditor";
import { PromoManager } from "./PromoManager";
import { formatEGP, cx } from "@/lib/format";
import { AdminLogout } from "./AdminLogout";
import { NotificationsBell } from "./NotificationsBell";
import { C, type Lang } from "./catalog-copy";

export function CatalogDashboard({ initialLang }: { initialLang: Lang }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const c = C[lang];
  const [products, setProducts] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<CategoryDef[]>([]);
  const [promos, setPromos] = useState<PromoDef[]>([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [stockFilter, setStockFilter] = useState<"all" | "available" | "low" | "out">("all");
  const [confirmReset, setConfirmReset] = useState(false);
  const [restoreData, setRestoreData] = useState<{
    products: unknown;
    categories?: unknown;
    promos?: unknown;
    name: string;
  } | null>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/catalog");
        const data = (await res.json()) as {
          ok?: boolean;
          products?: Product[];
          categories?: CategoryDef[];
          promos?: PromoDef[];
        };
        if (!alive) return;
        if (!res.ok || !data.ok || !Array.isArray(data.products)) {
          setError(c.loadError);
          return;
        }
        setProducts(data.products);
        if (Array.isArray(data.categories)) setCategories(data.categories);
        if (Array.isArray(data.promos)) setPromos(data.promos);
      } catch {
        if (alive) setError(c.loadError);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const putBody = async (body: unknown) => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        products?: Product[];
        categories?: CategoryDef[];
        promos?: PromoDef[];
      };
      if (!res.ok || !data.ok || !Array.isArray(data.products)) throw new Error("save failed");
      setProducts(data.products);
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (Array.isArray(data.promos)) setPromos(data.promos);
      setDraft(null);
      setConfirmReset(false);
      setConfirmDelete(null);
      setSaved(true);
    } catch {
      setError(c.saveError);
    } finally {
      setSaving(false);
    }
  };

  const saveCategories = (next: CategoryDef[]) => {
    void putBody({ categories: next });
  };

  const savePromos = (next: PromoDef[]) => {
    void putBody({ promos: next });
  };

  const categoryCounts = (products ?? []).reduce<Record<string, number>>(
    (acc, p) => ({ ...acc, [p.category]: (acc[p.category] ?? 0) + 1 }),
    {}
  );

  const stockBucket = (p: Product): "available" | "low" | "out" => {
    const entries = lowStockEntries(p);
    if (entries.some((e) => e.qty === 0)) return "out";
    if (entries.length > 0) return "low";
    return "available";
  };
  const stockCounts = {
    all: products?.length ?? 0,
    available: (products ?? []).filter((p) => stockBucket(p) === "available").length,
    low: (products ?? []).filter((p) => stockBucket(p) === "low").length,
    out: (products ?? []).filter((p) => stockBucket(p) === "out").length,
  };
  const visibleProducts =
    stockFilter === "all"
      ? products ?? []
      : (products ?? []).filter((p) => stockBucket(p) === stockFilter);

  const saveDraft = (next: Product) => {
    if (!products) return;
    const list = isNew ? [...products, next] : products.map((p) => (p.id === next.id ? next : p));
    void putBody({ products: list });
  };

  const downloadBackup = async () => {
    try {
      const res = await fetch("/api/admin/catalog");
      if (!res.ok) throw new Error("backup failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
      const a = document.createElement("a");
      a.href = url;
      a.download = `tarvo-catalog-backup-${stamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
      try {
        window.localStorage.setItem("tarvo_last_backup_at", new Date().toISOString());
      } catch {
        /* ignore */
      }
    } catch {
      setError(c.backupError);
    }
  };

  const onRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as {
        products?: unknown;
        categories?: unknown;
        promos?: unknown;
      };
      if (!Array.isArray(parsed.products)) throw new Error("invalid backup");
      setRestoreData({
        products: parsed.products,
        categories: parsed.categories,
        promos: parsed.promos,
        name: file.name,
      });
      setError("");
    } catch {
      setError(c.restoreInvalid);
    }
  };

  const confirmRestore = () => {
    if (!restoreData) return;
    void putBody({
      products: restoreData.products,
      ...(restoreData.categories !== undefined
        ? { categories: restoreData.categories }
        : {}),
      ...(restoreData.promos !== undefined ? { promos: restoreData.promos } : {}),
    });
    setRestoreData(null);
  };

  const startNew = () => {
    const id = `p-${Date.now().toString(36)}`;
    setDraft({
      id,
      slug: id,
      name: { en: "", ar: "" },
      subtitle: { en: "", ar: "" },
      price: 0,
      category: "tops",
      gender: "unisex",
      colors: [{ name: { en: "", ar: "" }, hex: "#111111" }],
      sizes: ["M"],
      image: "",
      imageAlt: { en: "", ar: "" },
      story: { en: "", ar: "" },
      fit: { en: "", ar: "" },
      fabric: { en: "", ar: "" },
      care: { en: "", ar: "" },
      details: [],
      drop: "001",
    });
    setIsNew(true);
    setSaved(false);
    setError("");
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-bone/10 pb-6">
        <div>
          <p className="eyebrow">
            <span className="dot-live" />
            {c.studio}
          </p>
          <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)]">{c.title}</h1>
          <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-bone/70">{c.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex overflow-hidden rounded-full border border-bone/20 text-[10px] tracking-[0.12em] uppercase">
            {(["ar", "en"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={cx("px-4 py-2 transition", lang === l ? "bg-bone text-ink" : "text-bone/60 hover:text-bone")}
              >
                {l === "ar" ? "عربي" : "EN"}
              </button>
            ))}
          </div>
          <Link
            href="/admin/orders"
            className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.orders}
          </Link>
          <Link
            href="/admin/accounting"
            className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.accLink}
          </Link>
          <Link
            href="/"
            className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.store}
          </Link>
          <NotificationsBell lang={lang} />
          <AdminLogout label={c.signOut} />
        </div>
      </div>

      {saved && (
        <p className="mt-5 rounded-[3px] border border-sand/40 bg-sand/10 px-4 py-3 text-[11.5px] text-sand">
          {c.saved}
        </p>
      )}
      {error && !draft && (
        <p className="mt-5 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] text-[#e0a08c]">
          {error}
        </p>
      )}

      {products === null && !error && <p className="mt-10 text-[12px] text-bone/65">{c.loading}</p>}

      {products && !draft && (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={startNew} className="btn btn-bone">
              <span>{c.add}</span>
            </button>
            <button
              type="button"
              onClick={() => void downloadBackup()}
              className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.14em] text-bone/60 uppercase transition hover:border-bone hover:text-bone"
            >
              {c.backup}
            </button>
            <button
              type="button"
              onClick={() => restoreInputRef.current?.click()}
              className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.14em] text-bone/60 uppercase transition hover:border-bone hover:text-bone"
            >
              {c.restore}
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-hidden
              tabIndex={-1}
              onChange={(e) => {
                void onRestoreFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {confirmReset ? (
              <span className="flex flex-wrap items-center gap-3 text-[11px] text-bone/60">
                {c.resetConfirm}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void putBody({ reset: true })}
                  className="rounded-full border border-[#b4543e]/60 px-4 py-2 text-[10px] tracking-[0.12em] text-[#e0a08c] uppercase transition hover:bg-[#b4543e]/15"
                >
                  {c.yes}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone"
                >
                  {c.no}
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.14em] text-bone/60 uppercase transition hover:border-bone hover:text-bone"
              >
                {c.reset}
              </button>
            )}
          </div>

          {restoreData && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[3px] border border-sand/40 bg-sand/10 px-4 py-3 text-[11.5px] text-bone/75">
              <span>
                {c.restoreConfirm}{" "}
                <span dir="ltr" className="text-sand">
                  {restoreData.name}
                </span>{" "}
                ({Array.isArray(restoreData.products) ? restoreData.products.length : 0})
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={confirmRestore}
                  className="rounded-full border border-[#b4543e]/60 px-4 py-2 text-[10px] tracking-[0.12em] text-[#e0a08c] uppercase transition hover:bg-[#b4543e]/15 disabled:opacity-40"
                >
                  {c.restoreYes}
                </button>
                <button
                  type="button"
                  onClick={() => setRestoreData(null)}
                  className="rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone"
                >
                  {c.no}
                </button>
              </span>
            </div>
          )}

          {products.length === 0 ? (
            <p className="mt-10 text-[12px] text-bone/65">{c.empty}</p>
          ) : (
            <>
              <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Stock filter">
                {(
                  [
                    ["all", c.stockFilterAll],
                    ["available", c.stockFilterAvailable],
                    ["low", c.stockFilterLow],
                    ["out", c.stockFilterOut],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={stockFilter === key}
                    onClick={() => setStockFilter(key)}
                    className={cx(
                      "rounded-full border px-4 py-2 text-[10px] tracking-[0.1em] uppercase transition",
                      stockFilter === key
                        ? "border-bone bg-bone text-ink"
                        : "border-bone/20 text-bone/60 hover:border-bone/60 hover:text-bone"
                    )}
                  >
                    {label} · {stockCounts[key]}
                  </button>
                ))}
              </div>
              {visibleProducts.length === 0 ? (
                <p className="mt-6 text-[12px] text-bone/65">{c.stockFilterEmpty}</p>
              ) : (
            <div className="mt-6 grid gap-4">
              {visibleProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center gap-4 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt="" className="h-20 w-16 shrink-0 rounded-[2px] object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="display text-[17px] leading-tight">{lang === "ar" ? p.name.ar : p.name.en}</p>
                    <p className="mt-0.5 text-[11px] text-bone/65">
                      {lang === "ar" ? p.name.en : p.name.ar} · {p.id} · /{p.slug}
                    </p>
                    <p className="num mt-1 text-[12px] tabular-nums text-bone/70">
                      {formatEGP(p.price, lang)}
                      {p.compareAt && (
                        <span className="ms-2 text-bone/55 line-through">{formatEGP(p.compareAt, lang)}</span>
                      )}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {p.hidden && (
                        <span className="rounded-full border border-bone/25 px-2 py-0.5 text-[9px] tracking-[0.1em] text-bone/60 uppercase">
                          {c.hiddenBadge}
                        </span>
                      )}
                      {(p.soldOutSizes?.length ?? 0) > 0 && (
                        <span className="rounded-full border border-[#b4543e]/50 px-2 py-0.5 text-[9px] tracking-[0.1em] text-[#e0a08c] uppercase">
                          {(p.soldOutSizes?.length ?? 0)} {c.soldOut}
                        </span>
                      )}
                      {lowStockEntries(p).length > 0 && (
                        <span className="rounded-full border border-sand/50 px-2 py-0.5 text-[9px] tracking-[0.1em] text-sand uppercase">
                          {c.lowStockBadge} ({lowStockEntries(p).length})
                        </span>
                      )}
                    </div>
                  </div>
                  {confirmDelete === p.id ? (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-bone/60">
                      <span>{c.delConfirm}</span>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void putBody({ products: products.filter((x) => x.id !== p.id) })}
                        className="rounded-full border border-[#b4543e]/60 px-3.5 py-1.5 text-[10px] tracking-[0.12em] text-[#e0a08c] uppercase transition hover:bg-[#b4543e]/15"
                      >
                        {c.yes}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(null)}
                        className="rounded-full border border-bone/20 px-3.5 py-1.5 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone"
                      >
                        {c.no}
                      </button>
                    </div>
                  ) : (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDraft(JSON.parse(JSON.stringify(p)) as Product);
                          setIsNew(false);
                          setSaved(false);
                          setError("");
                        }}
                        className="btn btn-outline !px-5 !py-2.5"
                      >
                        <span>{c.edit}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(p.id)}
                        className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]"
                      >
                        {c.del}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
              )}
            </>
          )}
        </>
      )}

      {products && !draft && (
        <>
          <div id="categories" className="scroll-mt-24">
            <CategoryManager
              lang={lang}
              categories={categories}
              counts={categoryCounts}
              saving={saving}
              onSave={saveCategories}
            />
          </div>
          <div id="promos" className="scroll-mt-24">
            <PromoManager
              lang={lang}
              promos={promos}
              saving={saving}
              onSave={savePromos}
            />
          </div>
        </>
      )}

      {draft && (
        <ProductEditor
          key={draft.id}
          draft={draft}
          categories={categories}
          products={products ?? []}
          lang={lang}
          isNew={isNew}
          saving={saving}
          saveError={error}
          onChange={setDraft}
          onSave={saveDraft}
          onCancel={() => setDraft(null)}
          onDelete={() =>
            void putBody({ products: (products ?? []).filter((p) => p.id !== draft.id) })
          }
        />
      )}
    </>
  );
}
