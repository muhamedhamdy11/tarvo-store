"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import type { Bi, CategoryDef, Product, PromoDef } from "@/lib/data";
import { CategoryManager } from "./CategoryManager";
import { MediaField } from "./MediaField";
import { PromoManager } from "./PromoManager";
import { formatEGP, cx } from "@/lib/format";
import { AdminLogout } from "./AdminLogout";
import { NotificationsBell } from "./NotificationsBell";

const C = {
  ar: {
    studio: "الاستوديو — الكتالوج",
    title: "المنتجات",
    subtitle: "كل تعديل هنا بينعكس على المتجر مباشرة بعد الحفظ: منتجات وأسعار وخصومات وألوان ومقاسات ونفاد مخزون.",
    orders: "الأوردرات",
    store: "المتجر",
    signOut: "تسجيل الخروج",
    add: "إضافة منتج",
    edit: "تعديل",
    del: "حذف",
    delConfirm: "حذف هذا المنتج نهائيًا من الكتالوج؟",
    yes: "نعم، احذف",
    no: "لا",
    save: "حفظ التعديلات",
    saving: "جارٍ الحفظ…",
    cancel: "إلغاء",
    reset: "استعادة الافتراضي",
    resetConfirm: "استعادة منتجات المتجر الافتراضية؟ ستضيع كل تعديلات الكتالوج.",
    saved: "تم الحفظ — المتجر محدّث الآن.",
    saveError: "تعذّر الحفظ. تأكد من إنشاء جدول catalog في Supabase (شغّل supabase/schema.sql المحدث) ثم حاول مرة أخرى.",
    loadError: "تعذّر تحميل الكتالوج.",
    loading: "جارٍ تحميل الكتالوج…",
    empty: "لا توجد منتجات بعد. أضف أول منتج.",
    id: "المعرّف (ID)",
    slug: "الرابط (Slug)",
    nameEn: "الاسم (EN)",
    nameAr: "الاسم (عربي)",
    subEn: "وصف قصير (EN)",
    subAr: "وصف قصير (عربي)",
    price: "السعر (ج.م)",
    cost: "سعر التكلفة (ج.م) — لحساب الربح",
    accLink: "الحسابات",
    compareAt: "السعر قبل الخصم (اختياري)",
    category: "التصنيف",
    gender: "الفئة",
    drop: "التشكيلة",
    image: "صورة المنتج",
    imageHint: "الصورة الأساسية اللي تظهر في المتجر وصفحة المنتج.",
    badgeEn: "شارة (EN) — اختياري",
    badgeAr: "شارة (عربي) — اختياري",
    storyEn: "القصة (EN)",
    storyAr: "القصة (عربي)",
    fitEn: "القصة والمقاس (EN)",
    fitAr: "القصة والمقاس (عربي)",
    modelEn: "الموديل (EN) — اختياري",
    modelAr: "الموديل (عربي) — اختياري",
    fabricEn: "الخامة (EN)",
    fabricAr: "الخامة (عربي)",
    careEn: "العناية (EN)",
    careAr: "العناية (عربي)",
    colors: "الألوان",
    colorHex: "الكود",
    colorEn: "الاسم EN",
    colorAr: "الاسم عربي",
    addColor: "إضافة لون",
    colorImage: "صورة اللون (اختياري)",
    colorCard: "اللون",
    mainColor: "الأساسي",
    colorPhoto1: "الصورة الأولى",
    colorPhoto2: "الصورة الثانية (اختياري)",
    removeColor: "حذف اللون",
    sizes: "المقاسات (افصل بفاصلة)",
    soldOut: "نافد",
    soldOutHint: "علّم على المقاسات النافذة من المخزون — هتتعطل في صفحة المنتج والشيك أوت.",
    details: "التفاصيل",
    addDetail: "إضافة تفصيلة",
    hidden: "إخفاء من المتجر",
    hiddenBadge: "مخفي",
    catOuter: "طبقات خارجية",
    catTops: "قطع علوية",
    catBottoms: "بناطيل",
    catAcc: "إكسسوارات",
    gMen: "رجالي",
    gWomen: "نسائي",
    gUni: "للجنسين",
  },
  en: {
    studio: "Studio — Catalog",
    title: "Products",
    subtitle: "Every change here goes live on save: products, prices, discounts, colours, sizes and stock.",
    orders: "Orders",
    store: "Store",
    signOut: "Sign out",
    add: "Add product",
    edit: "Edit",
    del: "Delete",
    delConfirm: "Permanently delete this product from the catalog?",
    yes: "Yes, delete",
    no: "No",
    save: "Save changes",
    saving: "Saving…",
    cancel: "Cancel",
    reset: "Restore defaults",
    resetConfirm: "Restore the default storefront products? All catalog edits will be lost.",
    saved: "Saved — the storefront is updated.",
    saveError: "Could not save. Make sure the catalog table exists in Supabase (run the updated supabase/schema.sql), then try again.",
    loadError: "Could not load the catalog.",
    loading: "Loading catalog…",
    empty: "No products yet. Add the first one.",
    id: "ID",
    slug: "Slug",
    nameEn: "Name (EN)",
    nameAr: "Name (AR)",
    subEn: "Subtitle (EN)",
    subAr: "Subtitle (AR)",
    price: "Price (EGP)",
    cost: "Cost price (EGP) — for profit",
    accLink: "Accounting",
    compareAt: "Compare-at price (optional)",
    category: "Category",
    gender: "Gender",
    drop: "Drop",
    image: "Product image",
    imageHint: "The main photo shown on the shop and the product page.",
    badgeEn: "Badge (EN) — optional",
    badgeAr: "Badge (AR) — optional",
    storyEn: "Story (EN)",
    storyAr: "Story (AR)",
    fitEn: "Fit & sizing (EN)",
    fitAr: "Fit & sizing (AR)",
    modelEn: "Model (EN) — optional",
    modelAr: "Model (AR) — optional",
    fabricEn: "Fabric (EN)",
    fabricAr: "Fabric (AR)",
    careEn: "Care (EN)",
    careAr: "Care (AR)",
    colors: "Colours",
    colorHex: "Hex",
    colorEn: "Name EN",
    colorAr: "Name AR",
    addColor: "Add colour",
    colorImage: "Colour image (optional)",
    colorCard: "Colour",
    mainColor: "Primary",
    colorPhoto1: "Photo 1",
    colorPhoto2: "Photo 2 (optional)",
    removeColor: "Remove colour",
    sizes: "Sizes (comma separated)",
    soldOut: "Sold out",
    soldOutHint: "Mark sizes that are out of stock — they will be disabled on the product page and at checkout.",
    details: "Details",
    addDetail: "Add detail",
    hidden: "Hide from store",
    hiddenBadge: "Hidden",
    catOuter: "Outerwear",
    catTops: "Tops",
    catBottoms: "Bottoms",
    catAcc: "Accessories",
    gMen: "Men",
    gWomen: "Women",
    gUni: "Unisex",
  },
} as const;

type Lang = keyof typeof C;
type BiField = "name" | "subtitle" | "badge" | "story" | "fit" | "modelFit" | "fabric" | "care" | "imageAlt";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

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
  const [confirmReset, setConfirmReset] = useState(false);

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

  const setBi = (field: BiField, lk: "en" | "ar", v: string) =>
    setDraft((d) => {
      if (!d) return d;
      const cur = (d[field] as Bi | undefined) ?? { en: "", ar: "" };
      return { ...d, [field]: { ...cur, [lk]: v } };
    });

  const setImage = (url: string) => setDraft((d) => (d ? { ...d, image: url } : d));

  /** What the dashboard shows in a photo slot (gallery → legacy single). */
  const photoAt = (p: Product, ci: number, pi: number) =>
    p.colorGalleries?.[ci]?.[pi] ||
    (pi === 0 ? p.colorImages?.[ci] ?? "" : "");

  const setColorPhoto = (ci: number, pi: number, url: string) =>
    setDraft((d) => {
      if (!d) return d;
      const galleries = (d.colorGalleries ?? []).map((g) => [...(g ?? [])]);
      while (galleries.length <= ci) galleries.push([]);
      if (!galleries[ci][0] && d.colorImages?.[ci]) {
        galleries[ci][0] = d.colorImages[ci];
      }
      while (galleries[ci].length <= pi) galleries[ci].push("");
      galleries[ci][pi] = url;
      galleries[ci] = galleries[ci].slice(0, 2);

      const colorImages = [...(d.colorImages ?? [])];
      while (colorImages.length <= ci) colorImages.push("");
      colorImages[ci] = galleries[ci].find(Boolean) ?? "";

      return { ...d, colorGalleries: galleries, colorImages };
    });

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

  const saveDraft = () => {
    if (!draft || !products) return;
    const list = isNew ? [...products, draft] : products.map((p) => (p.id === draft.id ? draft : p));
    void putBody({ products: list });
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
      image: "/media/p-tee.jpg",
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
          <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-bone/45">{c.subtitle}</p>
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
      {error && (
        <p className="mt-5 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] text-[#e0a08c]">
          {error}
        </p>
      )}

      {products === null && !error && <p className="mt-10 text-[12px] text-bone/40">{c.loading}</p>}

      {products && !draft && (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={startNew} className="btn btn-bone">
              <span>{c.add}</span>
            </button>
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

          {products.length === 0 ? (
            <p className="mt-10 text-[12px] text-bone/40">{c.empty}</p>
          ) : (
            <div className="mt-8 grid gap-4">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center gap-4 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt="" className="h-20 w-16 shrink-0 rounded-[2px] object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="display text-[17px] leading-tight">{lang === "ar" ? p.name.ar : p.name.en}</p>
                    <p className="mt-0.5 text-[11px] text-bone/40">
                      {lang === "ar" ? p.name.en : p.name.ar} · {p.id} · /{p.slug}
                    </p>
                    <p className="num mt-1 text-[12px] tabular-nums text-bone/70">
                      {formatEGP(p.price, lang)}
                      {p.compareAt && (
                        <span className="ms-2 text-bone/30 line-through">{formatEGP(p.compareAt, lang)}</span>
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
        <form
          className="mt-8 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:p-7"
          onSubmit={(e) => {
            e.preventDefault();
            saveDraft();
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={c.id}>
              <input className="field" value={draft.id} disabled={!isNew} onChange={(e) => setDraft({ ...draft, id: e.target.value })} />
            </Field>
            <Field label={c.slug}>
              <input className="field" value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} dir="ltr" />
            </Field>
            <Field label={c.nameAr}>
              <input className="field" value={draft.name.ar} onChange={(e) => setBi("name", "ar", e.target.value)} />
            </Field>
            <Field label={c.nameEn}>
              <input className="field" value={draft.name.en} onChange={(e) => setBi("name", "en", e.target.value)} dir="ltr" />
            </Field>
            <Field label={c.subAr}>
              <input className="field" value={draft.subtitle.ar} onChange={(e) => setBi("subtitle", "ar", e.target.value)} />
            </Field>
            <Field label={c.subEn}>
              <input className="field" value={draft.subtitle.en} onChange={(e) => setBi("subtitle", "en", e.target.value)} dir="ltr" />
            </Field>
            <Field label={c.price}>
              <input
                className="field"
                type="number"
                min={0}
                step={1}
                value={draft.price}
                onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field label={c.compareAt}>
              <input
                className="field"
                type="number"
                min={0}
                step={1}
                value={draft.compareAt ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, compareAt: e.target.value === "" ? undefined : Number(e.target.value) || 0 })
                }
              />
            </Field>
            <Field label={c.cost}>
              <input
                className="field"
                type="number"
                min={0}
                step="0.01"
                value={draft.costPrice ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, costPrice: e.target.value === "" ? undefined : Number(e.target.value) || 0 })
                }
              />
            </Field>
            <Field label={c.category}>
              <select className="field" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                {categories.map((cat) => (
                  <option key={cat.key} value={cat.key} className="bg-ink">
                    {lang === "ar" ? cat.label.ar : cat.label.en}
                  </option>
                ))}
                {!categories.some((cat) => cat.key === draft.category) && draft.category && (
                  <option value={draft.category} className="bg-ink">
                    {draft.category}
                  </option>
                )}
              </select>
            </Field>
            <Field label={c.gender}>
              <select className="field" value={draft.gender} onChange={(e) => setDraft({ ...draft, gender: e.target.value as Product["gender"] })}>
                <option value="men" className="bg-ink">{c.gMen}</option>
                <option value="women" className="bg-ink">{c.gWomen}</option>
                <option value="unisex" className="bg-ink">{c.gUni}</option>
              </select>
            </Field>
            <Field label={c.drop}>
              <input className="field" value={draft.drop} onChange={(e) => setDraft({ ...draft, drop: e.target.value })} dir="ltr" />
            </Field>
          </div>

          <div className="mt-5">
            <MediaField
              lang={lang}
              label={c.image}
              hint={c.imageHint}
              value={draft.image}
              folder={`products/${draft.id}`}
              onChange={setImage}
            />
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Field label={c.badgeAr}>
              <input className="field" value={draft.badge?.ar ?? ""} onChange={(e) => setBi("badge", "ar", e.target.value)} />
            </Field>
            <Field label={c.badgeEn}>
              <input className="field" value={draft.badge?.en ?? ""} onChange={(e) => setBi("badge", "en", e.target.value)} dir="ltr" />
            </Field>
            <Field label={c.storyAr}>
              <textarea className="field resize-none" rows={4} value={draft.story.ar} onChange={(e) => setBi("story", "ar", e.target.value)} />
            </Field>
            <Field label={c.storyEn}>
              <textarea className="field resize-none" rows={4} value={draft.story.en} onChange={(e) => setBi("story", "en", e.target.value)} dir="ltr" />
            </Field>
            <Field label={c.fitAr}>
              <textarea className="field resize-none" rows={3} value={draft.fit.ar} onChange={(e) => setBi("fit", "ar", e.target.value)} />
            </Field>
            <Field label={c.fitEn}>
              <textarea className="field resize-none" rows={3} value={draft.fit.en} onChange={(e) => setBi("fit", "en", e.target.value)} dir="ltr" />
            </Field>
            <Field label={c.modelAr}>
              <input className="field" value={draft.modelFit?.ar ?? ""} onChange={(e) => setBi("modelFit", "ar", e.target.value)} />
            </Field>
            <Field label={c.modelEn}>
              <input className="field" value={draft.modelFit?.en ?? ""} onChange={(e) => setBi("modelFit", "en", e.target.value)} dir="ltr" />
            </Field>
            <Field label={c.fabricAr}>
              <input className="field" value={draft.fabric.ar} onChange={(e) => setBi("fabric", "ar", e.target.value)} />
            </Field>
            <Field label={c.fabricEn}>
              <input className="field" value={draft.fabric.en} onChange={(e) => setBi("fabric", "en", e.target.value)} dir="ltr" />
            </Field>
            <Field label={c.careAr}>
              <input className="field" value={draft.care.ar} onChange={(e) => setBi("care", "ar", e.target.value)} />
            </Field>
            <Field label={c.careEn}>
              <input className="field" value={draft.care.en} onChange={(e) => setBi("care", "en", e.target.value)} dir="ltr" />
            </Field>
          </div>

          <div className="mt-8">
            <p className="field-label">{c.colors}</p>
            <div className="grid gap-3">
              {draft.colors.map((col, i) => (
                <div key={i} className="rounded-[3px] border border-bone/12 bg-[#0b0b0e]/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-5 w-5 shrink-0 rounded-full ring-1 ring-bone/25"
                        style={{ background: /^#[0-9a-f]{6}$/i.test(col.hex) ? col.hex : "#cccccc" }}
                      />
                      <span className="text-[10px] tracking-[0.12em] text-bone/45 uppercase">
                        {c.colorCard} {i + 1}
                      </span>
                      {i === 0 && (
                        <span className="rounded-full border border-bone/15 px-2 py-0.5 text-[8.5px] text-bone/35">
                          {c.mainColor}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={draft.colors.length <= 1}
                      onClick={() =>
                        setDraft((d) =>
                          d
                            ? {
                                ...d,
                                colors: d.colors.filter((_, xi) => xi !== i),
                                colorImages: (d.colorImages ?? []).filter((_, xi) => xi !== i),
                                colorGalleries: (d.colorGalleries ?? []).filter((_, xi) => xi !== i),
                              }
                            : d
                        )
                      }
                      className="rounded-full border border-bone/20 px-3.5 py-2 text-[9px] tracking-[0.1em] text-bone/50 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c] disabled:opacity-25"
                    >
                      ✕ {c.removeColor}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-end gap-3">
                    <input
                      type="color"
                      value={/^#[0-9a-f]{6}$/i.test(col.hex) ? col.hex : "#cccccc"}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          colors: draft.colors.map((x, xi) => (xi === i ? { ...x, hex: e.target.value } : x)),
                        })
                      }
                      className="h-11 w-14 shrink-0 cursor-pointer rounded-[3px] border border-bone/20 bg-transparent"
                      aria-label={c.colorHex}
                    />
                    <Field label={c.colorHex}>
                      <input
                        className="field w-28"
                        value={col.hex}
                        dir="ltr"
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            colors: draft.colors.map((x, xi) => (xi === i ? { ...x, hex: e.target.value } : x)),
                          })
                        }
                      />
                    </Field>
                    <Field label={c.colorEn}>
                      <input
                        className="field w-36"
                        value={col.name.en}
                        dir="ltr"
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            colors: draft.colors.map((x, xi) =>
                              xi === i ? { ...x, name: { ...x.name, en: e.target.value } } : x
                            ),
                          })
                        }
                      />
                    </Field>
                    <Field label={c.colorAr}>
                      <input
                        className="field w-36"
                        value={col.name.ar}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            colors: draft.colors.map((x, xi) =>
                              xi === i ? { ...x, name: { ...x.name, ar: e.target.value } } : x
                            ),
                          })
                        }
                      />
                    </Field>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <MediaField
                      compact
                      className="w-full"
                      lang={lang}
                      label={c.colorPhoto1}
                      value={photoAt(draft, i, 0)}
                      folder={`products/${draft.id}`}
                      onChange={(url) => setColorPhoto(i, 0, url)}
                    />
                    <MediaField
                      compact
                      className="w-full"
                      lang={lang}
                      label={c.colorPhoto2}
                      value={photoAt(draft, i, 1)}
                      folder={`products/${draft.id}`}
                      onChange={(url) => setColorPhoto(i, 1, url)}
                    />
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setDraft((d) =>
                  d
                    ? {
                        ...d,
                        colors: [...d.colors, { name: { en: "", ar: "" }, hex: "#111111" }],
                        colorImages: [...(d.colorImages ?? []), ""],
                        colorGalleries: [...(d.colorGalleries ?? []), []],
                      }
                    : d
                )
              }
              className="mt-3 rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              + {c.addColor}
            </button>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <Field label={c.sizes}>
              <input
                className="field"
                value={draft.sizes.join(", ")}
                dir="ltr"
                onChange={(e) => {
                  const sizes = [...new Set(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))];
                  setDraft({
                    ...draft,
                    sizes: sizes.length ? sizes : [""],
                    soldOutSizes: (draft.soldOutSizes ?? []).filter((s) => sizes.includes(s)),
                  });
                }}
              />
              <span className="mt-1.5 block text-[10px] text-bone/35">{c.soldOutHint}</span>
            </Field>
            <div>
              <span className="field-label">{c.soldOut}</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {draft.sizes.filter(Boolean).map((s) => {
                  const out = draft.soldOutSizes?.includes(s) ?? false;
                  return (
                    <label
                      key={s}
                      className={cx(
                        "flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-[11px] transition",
                        out ? "border-[#b4543e]/60 text-[#e0a08c]" : "border-bone/20 text-bone/60 hover:border-bone/50"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={out}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            soldOutSizes: e.target.checked
                              ? [...(draft.soldOutSizes ?? []), s]
                              : (draft.soldOutSizes ?? []).filter((x) => x !== s),
                          })
                        }
                      />
                      <span dir="ltr">{s}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-8">
            <p className="field-label">{c.details}</p>
            <div className="grid gap-3">
              {draft.details.map((d, i) => (
                <div key={i} className="flex flex-wrap items-end gap-3">
                  <Field label={`${c.details} (EN)`}>
                    <input
                      className="field w-56"
                      value={d.en}
                      dir="ltr"
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          details: draft.details.map((x, xi) => (xi === i ? { ...x, en: e.target.value } : x)),
                        })
                      }
                    />
                  </Field>
                  <Field label={`${c.details} (${lang === "ar" ? "عربي" : "AR"})`}>
                    <input
                      className="field w-56"
                      value={d.ar}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          details: draft.details.map((x, xi) => (xi === i ? { ...x, ar: e.target.value } : x)),
                        })
                      }
                    />
                  </Field>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, details: draft.details.filter((_, xi) => xi !== i) })}
                    className="rounded-full border border-bone/20 px-3.5 py-2.5 text-[10px] text-bone/60 transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, details: [...draft.details, { en: "", ar: "" }] })}
              className="mt-3 rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              + {c.addDetail}
            </button>
          </div>

          <label className="mt-8 flex cursor-pointer items-center gap-3 text-[12px] text-bone/70">
            <input
              type="checkbox"
              checked={draft.hidden === true}
              onChange={(e) => setDraft({ ...draft, hidden: e.target.checked })}
              className="h-4 w-4 accent-[#c9ad8b]"
            />
            {c.hidden}
          </label>

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-bone/10 pt-6">
            <button type="submit" disabled={saving} className="btn btn-bone">
              <span>{saving ? c.saving : c.save}</span>
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="rounded-full border border-bone/20 px-6 py-3 text-[10px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {c.cancel}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
