"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Bi, CategoryDef, Product } from "@/lib/data";
import { MAX_COLOR_PHOTOS } from "@/lib/data";
import { formatEGP, cx } from "@/lib/format";
import { MediaField } from "./MediaField";
import { C, type Lang } from "./catalog-copy";

type BiField = "name" | "subtitle" | "badge" | "story" | "fit" | "modelFit" | "fabric" | "care" | "imageAlt";

type Props = {
  draft: Product;
  categories: CategoryDef[];
  products: Product[];
  lang: Lang;
  isNew: boolean;
  saving: boolean;
  /** Save/load error coming from the parent (shown near the sticky bar). */
  saveError?: string;
  onChange: (next: Product) => void;
  onSave: (next: Product) => void;
  onCancel: () => void;
  onDelete: () => void;
};

const STEPS = [
  { ar: "الأساسيات", en: "Basics", hintAr: "اسم المنتج وسعره وقسمه.", hintEn: "Name, price and category." },
  { ar: "الصور", en: "Photos", hintAr: "الصورة الأساسية اللي العميل بيشوفها.", hintEn: "The main photo customers see." },
  { ar: "الألوان والمقاسات", en: "Colours & sizes", hintAr: "الألوان وصورها والمقاسات.", hintEn: "Colours, their photos and sizes." },
  { ar: "الوصف", en: "Description", hintAr: "القصة والتفاصيل — اختياري.", hintEn: "Story and details — optional." },
] as const;

function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function uniqueSlug(base: string, ownId: string, list: Product[]) {
  const clean = base || "product";
  const taken = new Set(list.filter((p) => p.id !== ownId).map((p) => p.slug));
  let candidate = clean;
  let n = 2;
  while (taken.has(candidate)) candidate = `${clean}-${n++}`;
  return candidate;
}

function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="field-label">
        {label}
        {required && <span className="ms-1 text-[#e0a08c]">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-[10px] leading-relaxed text-bone/60">{hint}</span>}
      {error && <span className="mt-1.5 block text-[10.5px] text-[#e0a08c]">{error}</span>}
    </label>
  );
}

/**
 * The product editor as four short steps with a sticky action bar.
 * Non-technical friendly: no ID/slug on screen unless «البيانات المتقدمة»
 * is opened, the slug builds itself from the English name, and every
 * required field explains itself inline.
 */
export function ProductEditor({
  draft,
  categories,
  products,
  lang,
  isNew,
  saving,
  saveError,
  onChange,
  onSave,
  onCancel,
  onDelete,
}: Props) {
  const c = C[lang];
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [deleteName, setDeleteName] = useState("");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const initial = useRef(JSON.stringify(draft));
  const formRef = useRef<HTMLFormElement>(null);

  const dirty = JSON.stringify(draft) !== initial.current;
  const confirmName = (draft.name?.[lang] || draft.name?.en || draft.name?.ar || "").trim();
  const errorCount = Object.keys(errors).length;

  const clearErrors = (...keys: string[]) =>
    setErrors((prev) => {
      if (!keys.some((key) => key in prev)) return prev;
      const next = { ...prev };
      keys.forEach((key) => delete next[key]);
      return next;
    });

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const goStep = (next: number) => {
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const setBi = (field: BiField, lk: "en" | "ar", value: string) => {
    const next: Product = {
      ...draft,
      [field]: { ...((draft[field] as Bi | undefined) ?? { en: "", ar: "" }), [lk]: value },
    };
    if (field === "name") {
      if (lk === "ar") clearErrors("name.ar");
      if (lk === "en" && isNew && !slugTouched) {
        next.slug = uniqueSlug(slugify(value) || draft.id, draft.id, products);
      }
    }
    onChange(next);
  };

  const photoAt = (p: Product, ci: number, pi: number) =>
    p.colorGalleries?.[ci]?.[pi] || (pi === 0 ? p.colorImages?.[ci] ?? "" : "");

  const setColorPhoto = (ci: number, pi: number, url: string) => {
    const galleries = (draft.colorGalleries ?? []).map((g) => [...(g ?? [])]);
    while (galleries.length <= ci) galleries.push([]);
    if (!galleries[ci][0] && draft.colorImages?.[ci]) galleries[ci][0] = draft.colorImages[ci];
    while (galleries[ci].length <= pi) galleries[ci].push("");
    galleries[ci][pi] = url;
    galleries[ci] = galleries[ci].slice(0, MAX_COLOR_PHOTOS);

    const colorImages = [...(draft.colorImages ?? [])];
    while (colorImages.length <= ci) colorImages.push("");
    colorImages[ci] = galleries[ci].find(Boolean) ?? "";

    onChange({ ...draft, colorGalleries: galleries, colorImages });
  };

  const basicsOk = Boolean(
    draft.name.ar.trim() &&
      draft.price > 0 &&
      !(draft.compareAt !== undefined && draft.compareAt > 0 && draft.compareAt <= draft.price)
  );
  const photosOk = Boolean(draft.image.trim());
  const variantsOk = Boolean(
    draft.sizes.filter(Boolean).length &&
      draft.colors.length &&
      draft.colors.every((color) => color.name.ar.trim() && /^#[0-9a-f]{6}$/i.test(color.hex))
  );

  const validate = (product: Product) => {
    const found: Record<string, string> = {};
    if (!product.name.ar.trim()) found["name.ar"] = c.errName;
    if (!(product.price > 0)) found["price"] = c.errPrice;
    if (
      product.compareAt !== undefined &&
      product.compareAt > 0 &&
      product.compareAt <= product.price
    ) {
      found["compareAt"] = c.errCompare;
    }
    if (!product.image.trim()) found["image"] = c.errImage;
    if (!product.sizes.filter(Boolean).length) found["sizes"] = c.errSizes;
    if (!product.colors.length) found["colors"] = c.errColorName;
    const skuClean = (product.sku ?? "").trim().toUpperCase();
    if (skuClean && !/^[A-Z0-9][A-Z0-9-]{2,29}$/.test(skuClean)) {
      found["sku"] = c.errSku;
    } else if (
      skuClean &&
      products.some((p) => p.id !== product.id && (p.sku ?? "").toUpperCase() === skuClean)
    ) {
      found["sku"] = c.skuUniq;
    }
    product.colors.forEach((color, index) => {
      if (!/^#[0-9a-f]{6}$/i.test(color.hex)) {
        found[`color.${index}`] = c.errColorHex;
      } else if (!color.name.ar.trim()) {
        found[`color.${index}`] = c.errColorName;
      }
    });
    return found;
  };

  const stepFor = (key: string) =>
    key === "image" ? 1 : key.startsWith("color") || key === "sizes" || key === "colors" ? 2 : 0;

  const submit = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const found = validate(draft);
    if (Object.keys(found).length) {
      setErrors(found);
      goStep(stepFor(Object.keys(found)[0]));
      return;
    }
    setErrors({});
    const base = slugify(draft.slug) || slugify(draft.name.en) || draft.id;
    const slug = uniqueSlug(base, draft.id, products);
    onSave(slug === draft.slug ? draft : { ...draft, slug });
  };

  const requestCancel = () => {
    if (dirty) setConfirmCancel(true);
    else onCancel();
  };

  const categoryLabel = (() => {
    const cat = categories.find((row) => row.key === draft.category);
    if (!cat) return draft.category;
    return cat.label[lang] || cat.label[lang === "ar" ? "en" : "ar"] || draft.category;
  })();

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      className="mt-8 scroll-mt-28 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4 md:p-7"
    >
      {/* Summary */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-bone/10 pb-5">
        <div className="flex min-w-0 items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={draft.image || "/media/p-hoodie.jpg"}
            alt=""
            className="h-16 w-14 shrink-0 rounded-[2px] object-cover ring-1 ring-bone/15 md:h-20 md:w-16"
          />
          <div className="min-w-0">
            <p className="eyebrow">
              <span className="dot-live" />
              {isNew ? c.newTitle : c.editTitle}
            </p>
            <h2 className="display mt-1.5 truncate text-[clamp(1.3rem,3vw,1.9rem)]">
              {draft.name.ar || draft.name.en || c.newTitle}
            </h2>
            <p className="num mt-1 text-[11px] tabular-nums text-bone/70">
              {draft.price > 0 ? formatEGP(draft.price, lang) : c.priceEmpty}
              {" · "}
              {categoryLabel}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isNew && (
            <a
              href={`/product/${draft.slug}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              {c.preview}
            </a>
          )}
          <span
            className={cx(
              "rounded-full border px-3 py-1.5 text-[9px] tracking-[0.1em] uppercase",
              dirty ? "border-sand/40 text-sand" : "border-bone/15 text-bone/65"
            )}
          >
            {dirty ? c.unsaved : c.savedLatest}
          </span>
        </div>
      </div>

      {/* Steps */}
      <div
        role="tablist"
        aria-label={lang === "ar" ? "خطوات تعديل المنتج" : "Product steps"}
        className="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {STEPS.map((item, index) => {
          const active = step === index;
          const done = index === 0 ? basicsOk : index === 1 ? photosOk : index === 2 ? variantsOk : false;
          const hasError =
            index === 0
              ? Boolean(errors["name.ar"] || errors.price || errors.compareAt)
              : index === 1
                ? Boolean(errors.image)
                : index === 2
                  ? Boolean(errors.sizes || errors.colors || Object.keys(errors).some((k) => k.startsWith("color.")))
                  : false;
          return (
            <button
              key={item.en}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="product-step-panel"
              onClick={() => goStep(index)}
              className={cx(
                "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-[10px] tracking-[0.1em] uppercase transition",
                active
                  ? "border-bone bg-bone text-ink"
                  : hasError
                    ? "border-[#b4543e]/60 text-[#e0a08c]"
                    : done
                      ? "border-sand/40 text-sand"
                      : "border-bone/20 text-bone/55 hover:border-bone/60 hover:text-bone"
              )}
            >
              <span
                className={cx(
                  "num grid h-5 w-5 place-items-center rounded-full text-[9.5px] tabular-nums",
                  active ? "bg-ink/10 text-ink" : "bg-bone/10 text-bone/60"
                )}
              >
                {done && !active && index < 3 ? "✓" : index + 1}
              </span>
              {lang === "ar" ? item.ar : item.en}
            </button>
          );
        })}
      </div>

      <div id="product-step-panel" className="mt-6">
        <div className="mb-5">
          <h3 className="text-[13px] font-medium text-bone/85">
            {lang === "ar" ? STEPS[step].ar : STEPS[step].en}
          </h3>
          <p className="mt-1 text-[10.5px] leading-relaxed text-bone/65">
            {lang === "ar" ? STEPS[step].hintAr : STEPS[step].hintEn}
          </p>
        </div>

        {errorCount > 0 && (
          <p className="mb-5 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11px] text-[#e0a08c]">
            {c.errSummary}
          </p>
        )}

        {step === 0 && (
          <div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={c.nameAr} required error={errors["name.ar"]} hint={c.nameHint}>
                <input
                  className={cx("field", errors["name.ar"] && "!border-[#b4543e]")}
                  value={draft.name.ar}
                  onChange={(e) => setBi("name", "ar", e.target.value)}
                  autoFocus
                />
              </Field>
              <Field label={c.nameEn}>
                <input
                  className="field"
                  value={draft.name.en}
                  onChange={(e) => setBi("name", "en", e.target.value)}
                  dir="ltr"
                />
              </Field>
              <Field label={c.subAr}>
                <input
                  className="field"
                  value={draft.subtitle.ar}
                  onChange={(e) => setBi("subtitle", "ar", e.target.value)}
                />
              </Field>
              <Field label={c.subEn}>
                <input
                  className="field"
                  value={draft.subtitle.en}
                  onChange={(e) => setBi("subtitle", "en", e.target.value)}
                  dir="ltr"
                />
              </Field>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <Field label={c.price} required error={errors.price}>
                <input
                  className={cx("field", errors.price && "!border-[#b4543e]")}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="decimal"
                  value={draft.price || ""}
                  onChange={(e) => {
                    clearErrors("price");
                    onChange({ ...draft, price: Number(e.target.value) || 0 });
                  }}
                />
              </Field>
              <Field label={c.compareAt} error={errors.compareAt}>
                <input
                  className={cx("field", errors.compareAt && "!border-[#b4543e]")}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="decimal"
                  value={draft.compareAt ?? ""}
                  onChange={(e) => {
                    clearErrors("compareAt");
                    onChange({
                      ...draft,
                      compareAt: e.target.value === "" ? undefined : Number(e.target.value) || 0,
                    });
                  }}
                />
              </Field>
              <Field label={c.cost}>
                <input
                  className="field"
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={draft.costPrice ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...draft,
                      costPrice: e.target.value === "" ? undefined : Number(e.target.value) || 0,
                    })
                  }
                />
              </Field>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Field label={c.category}>
                <select
                  className="field"
                  value={draft.category}
                  onChange={(e) => onChange({ ...draft, category: e.target.value })}
                >
                  {categories.map((cat) => (
                    <option key={cat.key} value={cat.key} className="bg-ink">
                      {cat.label[lang] || cat.label[lang === "ar" ? "en" : "ar"]}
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
                <select
                  className="field"
                  value={draft.gender}
                  onChange={(e) => onChange({ ...draft, gender: e.target.value as Product["gender"] })}
                >
                  <option value="men" className="bg-ink">
                    {c.gMen}
                  </option>
                  <option value="women" className="bg-ink">
                    {c.gWomen}
                  </option>
                  <option value="unisex" className="bg-ink">
                    {c.gUni}
                  </option>
                </select>
              </Field>
            </div>

            <label className="mt-6 flex cursor-pointer items-center gap-3 text-[12px] text-bone/70">
              <input
                type="checkbox"
                checked={draft.hidden === true}
                onChange={(e) => onChange({ ...draft, hidden: e.target.checked })}
                className="h-4 w-4 accent-[#c9ad8b]"
              />
              {c.hidden}
            </label>
          </div>
        )}

        {step === 1 && (
          <div>
            <MediaField
              lang={lang}
              label={c.image}
              hint={c.imageHint}
              value={draft.image}
              folder={`products/${draft.id}`}
              onChange={(url) => {
                clearErrors("image");
                onChange({ ...draft, image: url });
              }}
            />
            {errors.image && <p className="mt-2 text-[10.5px] text-[#e0a08c]">{errors.image}</p>}
            <p className="mt-5 text-[11px] leading-relaxed text-bone/65">{c.photosOtherColours}</p>
          </div>
        )}

        {step === 2 && (
          <div>
            <div className="grid gap-3">
              {draft.colors.map((col, i) => (
                <div key={i} className="rounded-[3px] border border-bone/12 bg-[#08080a] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-5 w-5 shrink-0 rounded-full ring-1 ring-bone/25"
                        style={{ background: /^#[0-9a-f]{6}$/i.test(col.hex) ? col.hex : "#cccccc" }}
                      />
                      <span className="text-[10px] tracking-[0.12em] text-bone/70 uppercase">
                        {c.colorCard} {i + 1}
                      </span>
                      {i === 0 && (
                        <span className="rounded-full border border-bone/15 px-2 py-0.5 text-[8.5px] text-bone/60">
                          {c.mainColor}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={draft.colors.length <= 1}
                      onClick={() => {
                        setErrors({});
                        onChange({
                          ...draft,
                          colors: draft.colors.filter((_, xi) => xi !== i),
                          colorImages: (draft.colorImages ?? []).filter((_, xi) => xi !== i),
                          colorGalleries: (draft.colorGalleries ?? []).filter((_, xi) => xi !== i),
                        });
                      }}
                      className="rounded-full border border-bone/20 px-3.5 py-2 text-[9px] tracking-[0.1em] text-bone/70 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c] disabled:opacity-25"
                    >
                      ✕ {c.removeColor}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-end gap-3">
                    <div className="flex flex-col items-center gap-1.5">
                      <input
                        type="color"
                        value={/^#[0-9a-f]{6}$/i.test(col.hex) ? col.hex : "#cccccc"}
                        onChange={(e) => {
                          clearErrors(`color.${i}`);
                          onChange({
                            ...draft,
                            colors: draft.colors.map((x, xi) => (xi === i ? { ...x, hex: e.target.value } : x)),
                          });
                        }}
                        className="h-12 w-16 shrink-0 cursor-pointer rounded-[3px] border border-bone/20 bg-transparent"
                        aria-label={c.colorHex}
                      />
                      <span className="num text-[9px] tabular-nums text-bone/55" dir="ltr">
                        {col.hex}
                      </span>
                    </div>
                    <Field label={c.colorAr}>
                      <input
                        className={cx("field w-full sm:w-44", errors[`color.${i}`] && "!border-[#b4543e]")}
                        value={col.name.ar}
                        onChange={(e) => {
                          clearErrors(`color.${i}`);
                          onChange({
                            ...draft,
                            colors: draft.colors.map((x, xi) =>
                              xi === i ? { ...x, name: { ...x.name, ar: e.target.value } } : x
                            ),
                          });
                        }}
                      />
                    </Field>
                    <Field label={c.colorEn}>
                      <input
                        className="field w-full sm:w-44"
                        value={col.name.en}
                        dir="ltr"
                        onChange={(e) =>
                          onChange({
                            ...draft,
                            colors: draft.colors.map((x, xi) =>
                              xi === i ? { ...x, name: { ...x.name, en: e.target.value } } : x
                            ),
                          })
                        }
                      />
                    </Field>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[9px] tracking-[0.1em] text-bone/55 uppercase transition hover:text-bone/55">
                      {c.colorCodeAdvanced}
                    </summary>
                    <div className="mt-2 max-w-[12rem]">
                      <Field label={c.colorHex}>
                        <input
                          className="field"
                          value={col.hex}
                          dir="ltr"
                          onChange={(e) => {
                            clearErrors(`color.${i}`);
                            onChange({
                              ...draft,
                              colors: draft.colors.map((x, xi) => (xi === i ? { ...x, hex: e.target.value } : x)),
                            });
                          }}
                        />
                      </Field>
                    </div>
                  </details>
                  {errors[`color.${i}`] && (
                    <p className="mt-2 text-[10.5px] text-[#e0a08c]">{errors[`color.${i}`]}</p>
                  )}

                  <div className="mt-4 grid gap-3 md:grid-cols-3">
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
                    <MediaField
                      compact
                      className="w-full"
                      lang={lang}
                      label={c.colorPhoto3}
                      value={photoAt(draft, i, 2)}
                      folder={`products/${draft.id}`}
                      onChange={(url) => setColorPhoto(i, 2, url)}
                    />
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-bone/60">{c.colorHint}</p>
                  {draft.sizes.filter(Boolean).length > 0 && (
                    <div className="mt-4">
                      <p className="field-label">{c.stockTitle}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {draft.sizes.filter(Boolean).map((s) => (
                          <label
                            key={s}
                            className="flex items-center gap-2 rounded-full border border-bone/20 px-3 py-1.5"
                          >
                            <span dir="ltr" className="text-[11px] text-bone/70">
                              {s}
                            </span>
                            <input
                              type="number"
                              min={0}
                              max={9999}
                              step={1}
                              inputMode="numeric"
                              dir="ltr"
                              className="num w-16 bg-transparent text-[12px] tabular-nums text-bone focus:outline-none"
                              placeholder="—"
                              aria-label={`${c.stockTitle}: ${s}`}
                              value={col.stock?.[s] ?? ""}
                              onChange={(e) => {
                                const stock = { ...(col.stock ?? {}) };
                                if (e.target.value === "") delete stock[s];
                                else
                                  stock[s] = Math.max(
                                    0,
                                    Math.min(9999, Math.floor(Number(e.target.value) || 0))
                                  );
                                onChange({
                                  ...draft,
                                  colors: draft.colors.map((x, xi) => {
                                    if (xi !== i) return x;
                                    const nextColor = { ...x };
                                    if (Object.keys(stock).length) nextColor.stock = stock;
                                    else delete nextColor.stock;
                                    return nextColor;
                                  }),
                                });
                              }}
                            />
                          </label>
                        ))}
                      </div>
                      <p className="mt-2 text-[10px] leading-relaxed text-bone/60">{c.stockHint}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...draft,
                  colors: [...draft.colors, { name: { en: "", ar: "" }, hex: "#111111" }],
                  colorImages: [...(draft.colorImages ?? []), ""],
                  colorGalleries: [...(draft.colorGalleries ?? []), []],
                })
              }
              className="mt-3 rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
            >
              + {c.addColor}
            </button>

            <div className="mt-7 grid gap-4 md:grid-cols-2">
              <Field label={c.sizes} required error={errors.sizes} hint={`${c.sizesExample} ${c.soldOutHint}`}>
                <input
                  className={cx("field", errors.sizes && "!border-[#b4543e]")}
                  value={draft.sizes.join(", ")}
                  dir="ltr"
                  onChange={(e) => {
                    clearErrors("sizes");
                    const sizes = [...new Set(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))];
                    onChange({
                      ...draft,
                      sizes: sizes.length ? sizes : [""],
                      soldOutSizes: (draft.soldOutSizes ?? []).filter((s) => sizes.includes(s)),
                    });
                  }}
                />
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
                          out
                            ? "border-[#b4543e]/60 text-[#e0a08c]"
                            : "border-bone/20 text-bone/60 hover:border-bone/50"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={out}
                          onChange={(e) =>
                            onChange({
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
          </div>
        )}

        {step === 3 && (
          <div>
            <p className="mb-5 text-[10.5px] leading-relaxed text-bone/65">{c.descriptionOptional}</p>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={c.storyAr}>
                <textarea
                  className="field resize-none"
                  rows={4}
                  value={draft.story.ar}
                  onChange={(e) => setBi("story", "ar", e.target.value)}
                />
              </Field>
              <Field label={c.storyEn}>
                <textarea
                  className="field resize-none"
                  rows={4}
                  value={draft.story.en}
                  onChange={(e) => setBi("story", "en", e.target.value)}
                  dir="ltr"
                />
              </Field>
              <Field label={c.fitAr}>
                <textarea
                  className="field resize-none"
                  rows={3}
                  value={draft.fit.ar}
                  onChange={(e) => setBi("fit", "ar", e.target.value)}
                />
              </Field>
              <Field label={c.fitEn}>
                <textarea
                  className="field resize-none"
                  rows={3}
                  value={draft.fit.en}
                  onChange={(e) => setBi("fit", "en", e.target.value)}
                  dir="ltr"
                />
              </Field>
              <Field label={c.fabricAr}>
                <input
                  className="field"
                  value={draft.fabric.ar}
                  onChange={(e) => setBi("fabric", "ar", e.target.value)}
                />
              </Field>
              <Field label={c.fabricEn}>
                <input
                  className="field"
                  value={draft.fabric.en}
                  onChange={(e) => setBi("fabric", "en", e.target.value)}
                  dir="ltr"
                />
              </Field>
              <Field label={c.careAr}>
                <input
                  className="field"
                  value={draft.care.ar}
                  onChange={(e) => setBi("care", "ar", e.target.value)}
                />
              </Field>
              <Field label={c.careEn}>
                <input
                  className="field"
                  value={draft.care.en}
                  onChange={(e) => setBi("care", "en", e.target.value)}
                  dir="ltr"
                />
              </Field>
            </div>

            <div className="mt-6">
              <p className="field-label">{c.details}</p>
              <div className="grid gap-3">
                {draft.details.map((detail, i) => (
                  <div key={i} className="flex flex-wrap items-end gap-3">
                    <Field label={`${c.details} (EN)`}>
                      <input
                        className="field w-full sm:w-56"
                        value={detail.en}
                        dir="ltr"
                        onChange={(e) =>
                          onChange({
                            ...draft,
                            details: draft.details.map((x, xi) =>
                              xi === i ? { ...x, en: e.target.value } : x
                            ),
                          })
                        }
                      />
                    </Field>
                    <Field label={`${c.details} (${lang === "ar" ? "عربي" : "AR"})`}>
                      <input
                        className="field w-full sm:w-56"
                        value={detail.ar}
                        onChange={(e) =>
                          onChange({
                            ...draft,
                            details: draft.details.map((x, xi) =>
                              xi === i ? { ...x, ar: e.target.value } : x
                            ),
                          })
                        }
                      />
                    </Field>
                    <button
                      type="button"
                      onClick={() => onChange({ ...draft, details: draft.details.filter((_, xi) => xi !== i) })}
                      className="rounded-full border border-bone/20 px-3.5 py-2.5 text-[10px] text-bone/60 transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...draft, details: [...draft.details, { en: "", ar: "" }] })}
                className="mt-3 rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
              >
                + {c.addDetail}
              </button>
            </div>

            <p className="mt-6 text-[11px] leading-relaxed text-bone/65">{c.finishHint}</p>
          </div>
        )}
      </div>

      {/* Advanced */}
      <details className="mt-7 rounded-[3px] border border-bone/12">
        <summary className="cursor-pointer list-none px-4 py-3 text-[10px] tracking-[0.12em] text-bone/70 uppercase transition hover:text-bone">
          {c.advance}
        </summary>
        <div className="border-t border-bone/10 p-4">
          <p className="mb-4 text-[10px] leading-relaxed text-bone/60">{c.advanceHint}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={c.slug} hint={isNew ? c.slugHint : c.slugWarn}>
              <input
                className="field"
                value={draft.slug}
                dir="ltr"
                onChange={(e) => {
                  setSlugTouched(true);
                  onChange({
                    ...draft,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
                  });
                }}
              />
            </Field>
            <Field label={c.id} hint={c.idHint}>
              <input className="field opacity-60" value={draft.id} dir="ltr" readOnly />
            </Field>
            <Field label={c.badgeAr}>
              <input
                className="field"
                value={draft.badge?.ar ?? ""}
                onChange={(e) => setBi("badge", "ar", e.target.value)}
              />
            </Field>
            <Field label={c.badgeEn}>
              <input
                className="field"
                value={draft.badge?.en ?? ""}
                onChange={(e) => setBi("badge", "en", e.target.value)}
                dir="ltr"
              />
            </Field>
            <Field label={c.modelAr}>
              <input
                className="field"
                value={draft.modelFit?.ar ?? ""}
                onChange={(e) => setBi("modelFit", "ar", e.target.value)}
              />
            </Field>
            <Field label={c.modelEn}>
              <input
                className="field"
                value={draft.modelFit?.en ?? ""}
                onChange={(e) => setBi("modelFit", "en", e.target.value)}
                dir="ltr"
              />
            </Field>
            <Field label={c.drop}>
              <input
                className="field"
                value={draft.drop}
                onChange={(e) => onChange({ ...draft, drop: e.target.value })}
                dir="ltr"
              />
            </Field>
            <Field label={c.skuLabel} hint={c.skuHint} error={errors.sku}>
              <input
                className="field num"
                value={draft.sku ?? ""}
                onChange={(e) => {
                  clearErrors("sku");
                  onChange({
                    ...draft,
                    sku: e.target.value.toUpperCase().replace(/\s+/g, "-"),
                  });
                }}
                placeholder="TAR-C001-HOD"
                dir="ltr"
              />
            </Field>
          </div>
        </div>
      </details>

      {/* Danger zone — deliberately away from save */}
      {!isNew && (
        <details className="mt-6 rounded-[3px] border border-[#b4543e]/35 bg-[#b4543e]/[0.05]">
          <summary className="cursor-pointer px-4 py-3 text-[10px] tracking-[0.12em] text-[#e0a08c] uppercase">
            {c.dangerZone}
          </summary>
          <div className="border-t border-[#b4543e]/25 p-4">
            <p className="text-[11px] leading-relaxed text-bone/65">{c.deleteProductConfirm}</p>
            <p className="mt-2 text-[11px] leading-relaxed text-bone/65">{c.deleteTypeName}</p>
            <input
              value={deleteName}
              onChange={(e) => setDeleteName(e.target.value)}
              placeholder={confirmName}
              aria-label={c.deleteTypeName}
              className="mt-2 w-full rounded-[3px] border border-bone/20 bg-ink/70 px-3 py-2.5 text-[12px] text-bone outline-none placeholder:text-bone/30 focus:border-[#b4543e]/60"
            />
            <button
              type="button"
              disabled={saving || !confirmName || deleteName.trim() !== confirmName}
              onClick={onDelete}
              className="mt-3 rounded-full border border-[#b4543e]/60 px-4 py-2.5 text-[10px] tracking-[0.1em] text-[#e0a08c] uppercase transition hover:bg-[#b4543e]/15 disabled:opacity-40"
            >
              {c.deleteProduct}
            </button>
          </div>
        </details>
      )}

      {/* Sticky action bar */}
      <div className="sticky bottom-3 z-30 mt-7 rounded-[3px] border border-bone/20 bg-[#0b0b0e]/95 p-3 shadow-[0_-10px_36px_rgba(0,0,0,0.45)] backdrop-blur">
        {saveError && (
          <p className="mb-3 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-3 py-2 text-[10.5px] text-[#e0a08c]">
            {saveError}
          </p>
        )}
        {confirmCancel ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-bone/65">{c.leaveConfirm}</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-full border border-[#b4543e]/60 px-4 py-2.5 text-[10px] tracking-[0.1em] text-[#e0a08c] uppercase transition hover:bg-[#b4543e]/15"
              >
                {c.leaveYes}
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/70 uppercase transition hover:border-bone"
              >
                {c.leaveNo}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={requestCancel}
                className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/65 uppercase transition hover:border-bone"
              >
                {c.cancel}
              </button>
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => goStep(step - 1)}
                  className="rounded-full border border-bone/20 px-4 py-2.5 text-[10px] tracking-[0.1em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
                >
                  {c.previous}
                </button>
              )}
              {step < STEPS.length - 1 && (
                <button
                  type="button"
                  onClick={() => goStep(step + 1)}
                  className="rounded-full border border-bone/30 px-5 py-2.5 text-[10px] tracking-[0.1em] text-bone/80 uppercase transition hover:border-bone hover:text-bone"
                >
                  {c.next}
                </button>
              )}
              <button type="submit" disabled={saving} className="btn btn-bone !px-6 !py-2.5">
                <span>{saving ? c.saving : c.save}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
