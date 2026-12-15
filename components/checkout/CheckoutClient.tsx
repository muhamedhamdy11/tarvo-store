"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/i18n";
import { formatEGP, cx, itemCount } from "@/lib/format";
import { socialLinks, BRAND } from "@/lib/data";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { track } from "@/lib/analytics";
import { deliveryEstimate } from "@/lib/delivery";
import {
  addRecentOrder,
  clearDetails,
  loadDetails,
  saveDetails,
} from "@/lib/checkout-storage";
import { ProductVisual } from "../ProductVisual";
import { Mark } from "../Logo";

const DEMO = process.env.NEXT_PUBLIC_PAYMENT_MODE !== "live";

const GOVERNORATES = [
  { en: "Cairo", ar: "القاهرة" },
  { en: "Giza", ar: "الجيزة" },
  { en: "Alexandria", ar: "الإسكندرية" },
  { en: "Qalyubia", ar: "القليوبية" },
  { en: "Port Said", ar: "بورسعيد" },
  { en: "Suez", ar: "السويس" },
  { en: "Damietta", ar: "دمياط" },
  { en: "Dakahlia", ar: "الدقهلية" },
  { en: "Sharqia", ar: "الشرقية" },
  { en: "Gharbia", ar: "الغربية" },
  { en: "Menoufia", ar: "المنوفية" },
  { en: "Beheira", ar: "البحيرة" },
  { en: "Kafr El Sheikh", ar: "كفر الشيخ" },
  { en: "Ismailia", ar: "الإسماعيلية" },
  { en: "Faiyum", ar: "الفيوم" },
  { en: "Beni Suef", ar: "بني سويف" },
  { en: "Minya", ar: "المنيا" },
  { en: "Asyut", ar: "أسيوط" },
  { en: "Sohag", ar: "سوهاج" },
  { en: "Qena", ar: "قنا" },
  { en: "Luxor", ar: "الأقصر" },
  { en: "Aswan", ar: "أسوان" },
  { en: "Red Sea", ar: "البحر الأحمر" },
  { en: "Matrouh", ar: "مطروح" },
  { en: "North Sinai", ar: "شمال سيناء" },
  { en: "South Sinai", ar: "جنوب سيناء" },
];

type Errors = Record<string, string>;

export function CheckoutClient() {
  const { t, bi, lang } = useLang();
  const {
    items,
    totals,
    promo,
    promoInput,
    setPromoInput,
    applyPromo,
    removePromo,
    note,
    setNote,
    clear,
    hydrated,
    setOpen: setCartOpen,
  } = useCart();
  const { settings } = useCatalogMeta();
  const catalog = useCatalog();
  const expressFee = settings?.expressFee ?? BRAND.expressFee;
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Errors>({});
  const [placing, setPlacing] = useState(false);
  const [serverError, setServerError] = useState("");
  const [placed, setPlaced] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [promoMessage, setPromoMessage] = useState("");
  const stepTopRef = useRef<HTMLDivElement>(null);
  const detailsLoaded = useRef(false);
  const stepMounted = useRef(false);

  const [form, setForm] = useState({
    first: "",
    last: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    governorate: "",
    postal: "",
    landmark: "",
    delivery: "standard" as "standard" | "express",
    // Cash on delivery only while payments are demo — never ask for a
    // real card number in a demo form. Online options return when live.
    payment: (DEMO ? "cod" : "card") as "card" | "wallet" | "cod",
    wallet: "vodafone" as "vodafone" | "instapay",
    cardNumber: "",
    cardName: "",
    exp: "",
    cvc: "",
    agree: false,
    whatsappOptIn: false,
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  };

  const deliveryFee = form.delivery === "express" ? expressFee : totals.shipping;
  const codFee = form.payment === "cod" ? 25 : 0;
  const grandTotal = Math.max(0, totals.subtotal - totals.discount + deliveryFee + codFee);
  const estimate = deliveryEstimate(form.delivery, form.governorate, lang).label;

  const beginTracked = useRef(false);
  useEffect(() => {
    if (!hydrated || beginTracked.current || items.length === 0) return;
    beginTracked.current = true;
    track("begin_checkout", {
      value: Math.max(0, totals.subtotal - totals.discount),
      items: items.map(({ line, product }) => ({
        id: product.id,
        name: product.name.en,
        price: product.price,
        qty: line.qty,
      })),
    });
  }, [hydrated, items, totals]);

  useEffect(() => {
    if (!hydrated || detailsLoaded.current) return;
    detailsLoaded.current = true;
    const saved = loadDetails();
    if (!saved) return;
    const keys = [
      "first",
      "last",
      "email",
      "phone",
      "address",
      "city",
      "governorate",
      "postal",
      "landmark",
    ] as const;
    if (!keys.some((key) => saved[key])) return;
    setForm((prev) => {
      const next = { ...prev };
      for (const key of keys) {
        if (!prev[key] && saved[key]) next[key] = saved[key];
      }
      return next;
    });
    setSavedBanner(true);
  }, [hydrated]);

  const cardBrand = useMemo(() => {
    const d = form.cardNumber.replace(/\D/g, "");
    if (/^4/.test(d)) return "VISA";
    if (/^(5[1-5]|2[2-7])/.test(d)) return "MASTERCARD";
    if (/^5078|^5061/.test(d)) return "MEEZA";
    return "";
  }, [form.cardNumber]);

  const focusFirstError = (list: Errors) => {
    const order = [
      "first",
      "last",
      "email",
      "phone",
      "address",
      "city",
      "governorate",
      "postal",
      "cardNumber",
      "cardName",
      "exp",
      "cvc",
      "agree",
    ];
    const key = order.find((name) => list[name]);
    if (!key) return;
    const id = key === "governorate" ? "gov" : key;
    window.requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      (el as HTMLElement).focus({ preventScroll: true });
    });
  };

  const validateStep1 = () => {
    const e: Errors = {};
    if (!form.first.trim()) e.first = t("checkout.requiredField");
    if (!form.last.trim()) e.last = t("checkout.requiredField");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = t("checkout.emailBad");
    if (!/^(?:\+?20|0)?1[0125]\d{8}$/.test(form.phone.replace(/[\s-]/g, "")))
      e.phone = t("checkout.phoneBad");
    if (!form.address.trim()) e.address = t("checkout.requiredField");
    if (!form.city.trim()) e.city = t("checkout.requiredField");
    if (!form.governorate) e.governorate = t("checkout.requiredField");
    if (form.postal.trim() && !/^\d{5}$/.test(form.postal.trim()))
      e.postal = bi({ en: "Egyptian postal codes are 5 digits.", ar: "الرمز البريدي المصري يتكون من ٥ أرقام." });
    setErrors(e);
    if (Object.keys(e).length > 0) focusFirstError(e);
    return Object.keys(e).length === 0;
  };

  const validateStep3 = () => {
    const e: Errors = {};
    if (form.payment === "card") {
      const digits = form.cardNumber.replace(/\D/g, "");
      if (digits.length < 15) e.cardNumber = t("checkout.requiredField");
      if (!form.cardName.trim()) e.cardName = t("checkout.requiredField");
      const m = form.exp.match(/^(\d{2}) \/ (\d{2})$/);
      if (!m) {
        e.exp = t("checkout.requiredField");
      } else {
        const month = Number(m[1]);
        const year = Number(m[2]);
        const now = new Date();
        const cy = now.getFullYear() % 100;
        if (month < 1 || month > 12 || year < cy) e.exp = t("checkout.requiredField");
      }
      if (!/^\d{3,4}$/.test(form.cvc)) e.cvc = t("checkout.requiredField");
    }
    if (!form.agree) e.agree = t("checkout.requiredField");
    setErrors(e);
    if (Object.keys(e).length > 0) focusFirstError(e);
    return Object.keys(e).length === 0;
  };

  const goToStep = (nextStep: number) => {
    setStep(nextStep);
    setServerError("");
    setPromoMessage("");
  };

  useEffect(() => {
    if (!stepMounted.current) {
      stepMounted.current = true;
      return;
    }
    const el = stepTopRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 124;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  }, [step]);

  const next = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2) {
      goToStep(3);
      return;
    }
    if (step === 3) {
      void placeOrder();
      return;
    }
    goToStep(step + 1);
  };

  const placeOrder = async () => {
    if (placing) return;
    if (totals.promoError) {
      setPromoMessage(
        totals.promoError === "min" ? t("cart.promoMin") : t("cart.promoInvalid")
      );
      return;
    }
    if (!validateStep3()) return;
    setPlacing(true);
    setServerError("");
    try {
      // One idempotency key per exact basket+buyer attempt: retries after a
      // dropped connection reuse it, so the server returns the same order
      // instead of creating a duplicate. A changed basket gets a fresh key.
      const fingerprint = JSON.stringify({
        items: items.map(({ line }) => ({
          id: line.id,
          size: line.size,
          color: line.color,
          qty: line.qty,
        })),
        promo,
        delivery: form.delivery,
        payment: form.payment,
        email: form.email,
        phone: form.phone,
      });
      let idempotencyKey = sessionStorage.getItem("tarvo-idem-key") || "";
      if (sessionStorage.getItem("tarvo-idem-fp") !== fingerprint || !idempotencyKey) {
        idempotencyKey =
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem("tarvo-idem-key", idempotencyKey);
        sessionStorage.setItem("tarvo-idem-fp", fingerprint);
      }
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({
          items: items.map(({ line }) => ({
            id: line.id,
            size: line.size,
            color: line.color,
            qty: line.qty,
          })),
          customer: {
            first: form.first,
            last: form.last,
            email: form.email,
            phone: form.phone,
            address: form.landmark.trim()
              ? `${form.address} — ${t("checkout.landmark")}: ${form.landmark.trim()}`
              : form.address,
            city: form.city,
            governorate: form.governorate,
            postal: form.postal,
          },
          delivery: form.delivery,
          payment: form.payment,
          promo,
          note,
          lang,
          whatsappOptIn: form.whatsappOptIn,
          cardLast4: form.cardNumber.replace(/\D/g, "").slice(-4) || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.message || t("checkout.error"));
        setPlacing(false);
        return;
      }

      sessionStorage.removeItem("tarvo-idem-key");
      sessionStorage.removeItem("tarvo-idem-fp");
      const details = {
        first: form.first,
        last: form.last,
        email: form.email,
        phone: form.phone,
        address: form.address,
        city: form.city,
        governorate: form.governorate,
        postal: form.postal,
        landmark: form.landmark,
      };
      saveDetails(details);
      addRecentOrder({
        id: data.orderId,
        email: form.email,
        phone: form.phone,
        total: data.total ?? grandTotal,
        createdAt: data.snapshot?.createdAt || new Date().toISOString(),
        items: totals.count,
      });

      const snapshot = {
        orderId: data.orderId,
        total: data.total ?? data.snapshot?.total ?? grandTotal,
        mode: data.mode || "demo",
        email: form.email,
        payment: form.payment,
        delivery: form.delivery,
        deliveryFee,
        subtotal: totals.subtotal,
        discount: totals.discount,
        codFee,
        emailed: Boolean(data.emailed),
        createdAt: data.snapshot?.createdAt,
        items: items.map(({ line, product }) => {
          const color = product.colors.find((c) => c.name.en === line.color) || product.colors[0];
          return {
            id: product.id,
            name: product.name,
            size: line.size,
            color: color.name,
            tone: color.hex,
            qty: line.qty,
            price: product.price,
          };
        }),
      };
      try {
        sessionStorage.setItem("tarvo_last_order", JSON.stringify(snapshot));
      } catch {
        /* ignore */
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      setPlaced(true);
      clear();
      router.push(
        `/checkout/success?order=${data.orderId}${DEMO && form.payment !== "cod" ? "&demo=1" : ""}`
      );
    } catch {
      setServerError(t("checkout.error"));
      setPlacing(false);
    }
  };

  const steps = [
    { n: 1, label: t("checkout.step1") },
    { n: 2, label: t("checkout.step2") },
    { n: 3, label: t("checkout.step3") },
  ];

  const applyPromoCode = () => {
    if (!promoInput.trim()) return;
    const result = applyPromo(promoInput);
    setPromoMessage(
      result === "ok"
        ? ""
        : result === "min"
          ? t("cart.promoMin")
          : t("cart.promoInvalid")
    );
  };

  if (!hydrated) {
    return (
      <div className="wrap flex min-h-[70vh] items-center justify-center pt-[132px]">
        <span className="text-[10px] tracking-[0.2em] text-bone/65 uppercase">
          {t("common.loading")}…
        </span>
      </div>
    );
  }

  if (placed) {
    return (
      <div className="grid min-h-[80vh] place-items-center pt-[132px]">
        <div className="flex flex-col items-center">
          <Mark className="h-12 w-12 text-sand" />
          <p className="mt-6 text-[10px] tracking-[0.22em] text-bone/65 uppercase">
            {t("checkout.placing")}
          </p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <section className="wrap flex min-h-[78vh] flex-col items-center justify-center pt-[132px] text-center">
        <Mark className="h-14 w-14 text-sand/50" />
        <h1 className="display mt-6 text-[clamp(2rem,5vw,3.4rem)]">{t("cart.empty")}</h1>
        <p className="mt-3 max-w-sm text-[13px] text-bone/70">
          {bi({ en: "Add a piece to begin checkout.", ar: "أضف قطعة لبدء إتمام الشراء." })}
        </p>
        <Link href="/shop" className="btn btn-bone mt-8">
          <span>{t("cart.emptyCta")}</span>
        </Link>

        {catalog.length > 0 && (
          <div className="mt-14 grid w-full max-w-3xl grid-cols-3 gap-3 text-start sm:gap-4">
            {catalog.slice(0, 3).map((p) => (
              <Link key={p.id} href={`/product/${p.slug}`} className="group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.image}
                  alt={bi(p.name)}
                  className="aspect-[4/5] w-full rounded-[2px] object-cover transition group-hover:opacity-85"
                />
                <p className="mt-2 truncate text-[11.5px] text-bone/80">{bi(p.name)}</p>
                <p className="num text-[11px] tabular-nums text-bone/55">
                  {formatEGP(p.price, lang)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="pb-24 pt-[132px] md:pt-[148px]">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-bone/10 pb-6">
          <div>
            <Link
              href="/shop"
              className="mb-4 inline-flex items-center gap-2 text-[9.5px] tracking-[0.16em] text-bone/65 uppercase transition hover:text-bone"
            >
              <svg viewBox="0 0 24 24" className="h-3 w-3 rtl:rotate-180" fill="none">
                <path d="M19 12H5m6 6-6-6 6-6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t("cart.continue")}
            </Link>
            <h1 className="display text-[clamp(2.2rem,5vw,3.6rem)]">{t("checkout.title")}</h1>
          </div>
          <div className="flex items-center gap-2 text-[9px] tracking-[0.16em] text-bone/65 uppercase">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
              <rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            {t("checkout.secure")}
          </div>
        </div>

        <div ref={stepTopRef} className="mt-6 flex scroll-mt-[128px] items-center gap-3">
          {steps.map((s, i) => (
            <div key={s.n} className={cx("flex items-center gap-3", i < 2 && "flex-1")}>
              <button
                type="button"
                onClick={() => {
                  if (s.n < step) goToStep(s.n);
                }}
                className="flex items-center gap-2.5"
                disabled={s.n > step}
              >
                <span className="step-dot" data-state={step === s.n ? "active" : step > s.n ? "done" : "idle"}>
                  {step > s.n ? "✓" : s.n}
                </span>
                <span
                  className={cx(
                    "hidden text-[9.5px] tracking-[0.16em] uppercase sm:block",
                    step === s.n ? "text-bone" : step > s.n ? "text-sand" : "text-bone/55"
                  )}
                >
                  {s.label}
                </span>
              </button>
              {i < 2 && <span className="h-px flex-1 bg-bone/12" />}
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 border-y border-bone/10 py-3 lg:hidden">
          <div>
            <p className="text-[9px] tracking-[0.14em] text-bone/60 uppercase">
              {itemCount(totals.count, lang)}
            </p>
            <p className="mt-1 text-[9.5px] text-bone/65">{estimate}</p>
          </div>
          <span className="num text-[16px] tabular-nums">
            {formatEGP(grandTotal, lang)}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
          className="mt-10 grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14"
        >
          <div>
            {step === 1 && (
              <div>
                <h2 className="display text-[26px] md:text-[30px]">{t("checkout.contactTitle")}</h2>
                <p className="mt-2 text-[12px] text-bone/65">{t("checkout.contactCopy")}</p>

                {savedBanner && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-sand/25 bg-sand/[0.05] px-4 py-3">
                    <p className="text-[11px] leading-relaxed text-bone/55">
                      {bi({
                        en: "We filled your details from your last order on this device. Edit anything you need.",
                        ar: "ملأنا بياناتك من آخر طلب على هذا الجهاز. يمكنك تعديل أي حقل.",
                      })}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        clearDetails();
                        setSavedBanner(false);
                        setForm((prev) => ({
                          ...prev,
                          first: "",
                          last: "",
                          email: "",
                          phone: "",
                          address: "",
                          city: "",
                          governorate: "",
                          postal: "",
                        }));
                      }}
                      className="text-[9.5px] tracking-[0.14em] text-sand uppercase underline underline-offset-4"
                    >
                      {bi({ en: "Start fresh", ar: "ابدأ من جديد" })}
                    </button>
                  </div>
                )}

                <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="first">{t("checkout.first")}</label>
                    <input
                      id="first"
                      className={cx("field", errors.first && "field-error")}
                      value={form.first}
                      onChange={(e) => set("first", e.target.value)}
                      autoComplete="given-name"
                    />
                    {errors.first && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.first}</p>}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="last">{t("checkout.last")}</label>
                    <input
                      id="last"
                      className={cx("field", errors.last && "field-error")}
                      value={form.last}
                      onChange={(e) => set("last", e.target.value)}
                      autoComplete="family-name"
                    />
                    {errors.last && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.last}</p>}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="email">{t("checkout.email")}</label>
                    <input
                      id="email"
                      type="email"
                      className={cx("field", errors.email && "field-error")}
                      value={form.email}
                      onChange={(e) => set("email", e.target.value)}
                      autoComplete="email"
                      placeholder="you@example.com"
                    />
                    {errors.email && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.email}</p>}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="phone">{t("checkout.phone")}</label>
                    <input
                      id="phone"
                      type="tel"
                      className={cx("field", errors.phone && "field-error")}
                      value={form.phone}
                      onChange={(e) => set("phone", e.target.value)}
                      autoComplete="tel"
                      placeholder="010 1234 5678"
                    />
                    {errors.phone ? (
                      <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.phone}</p>
                    ) : (
                      <p className="mt-1 text-[10px] text-bone/55">{t("checkout.phoneHint")}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="field-label" htmlFor="address">{t("checkout.address")}</label>
                    <input
                      id="address"
                      className={cx("field", errors.address && "field-error")}
                      value={form.address}
                      onChange={(e) => set("address", e.target.value)}
                      autoComplete="street-address"
                      placeholder={t("checkout.addressHint")}
                    />
                    {errors.address && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.address}</p>}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="city">{t("checkout.city")}</label>
                    <input
                      id="city"
                      className={cx("field", errors.city && "field-error")}
                      value={form.city}
                      onChange={(e) => set("city", e.target.value)}
                      autoComplete="address-level2"
                    />
                    {errors.city && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.city}</p>}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="gov">{t("checkout.governorate")}</label>
                    <div className="relative">
                      <select
                        id="gov"
                        value={form.governorate}
                        onChange={(e) => set("governorate", e.target.value)}
                        className={cx("field appearance-none pe-6", errors.governorate && "field-error")}
                        autoComplete="address-level1"
                      >
                        <option value="" className="bg-ink">—</option>
                        {GOVERNORATES.map((g) => (
                          <option key={g.en} value={g.en} className="bg-ink">
                            {bi(g)}
                          </option>
                        ))}
                      </select>
                      <span className="pointer-events-none absolute end-0 top-1/2 -translate-y-1/2 text-bone/55">
                        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
                          <path d="m2 4.5 4 4 4-4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                        </svg>
                      </span>
                    </div>
                    {errors.governorate && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.governorate}</p>}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="postal">{t("checkout.postal")}</label>
                    <input
                      id="postal"
                      className={cx("field", errors.postal && "field-error")}
                      value={form.postal}
                      onChange={(e) => set("postal", e.target.value)}
                      autoComplete="postal-code"
                      inputMode="numeric"
                      aria-invalid={Boolean(errors.postal)}
                    />
                    {errors.postal && (
                      <p className="mt-1 text-[10.5px] text-[#c17a63]" role="alert">
                        {errors.postal}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="landmark">{t("checkout.landmark")}</label>
                    <input
                      id="landmark"
                      className="field"
                      value={form.landmark}
                      onChange={(e) => set("landmark", e.target.value)}
                      autoComplete="off"
                      placeholder={t("checkout.landmarkHint")}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="display text-[26px] md:text-[30px]">{t("checkout.deliveryTitle")}</h2>
                <p className="mt-2 text-[12px] text-bone/65">
                  {bi({ en: "Packed the same day for orders before 2pm (Sunday to Thursday); Friday and Saturday orders leave on Sunday morning.", ar: "بنجهّز طلبك في نفس اليوم للطلبات قبل ٢ الظهر (الأحد–الخميس)، وطلبات الجمعة والسبت بتطلع صباح الأحد." })}
                </p>

                <div className="mt-8 space-y-3">
                  {(
                    [
                      {
                        key: "standard",
                        title: t("checkout.standard"),
                        sub: t("checkout.standardTime"),
                        price: totals.shipping,
                      },
                      {
                        key: "express",
                        title: t("checkout.express"),
                        sub: t("checkout.expressTime"),
                        price: expressFee,
                      },
                    ] as const
                  ).map((opt) => {
                    const active = form.delivery === opt.key;
                    return (
                      <button
                        type="button"
                        key={opt.key}
                        onClick={() => set("delivery", opt.key)}
                        className={cx(
                          "flex w-full items-center gap-4 rounded-[4px] border p-4 text-start transition md:p-5",
                          active ? "border-sand bg-sand/[0.06]" : "border-bone/15 hover:border-bone/35"
                        )}
                      >
                        <span
                          className={cx(
                            "grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                            active ? "border-sand" : "border-bone/30"
                          )}
                        >
                          {active && <span className="h-2.5 w-2.5 rounded-full bg-sand" />}
                        </span>
                        <span className="flex-1">
                          <span className="block text-[13px]">{opt.title}</span>
                          <span className="mt-0.5 block text-[10px] tracking-[0.04em] text-bone/65">
                            {opt.sub}
                          </span>
                        </span>
                        <span className="num text-[12px] tabular-nums text-bone/70">
                          {opt.price === 0 ? t("common.free") : formatEGP(opt.price, lang)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-4 flex items-center justify-between gap-3 text-[10.5px] tracking-[0.06em] text-bone/65">
                  <span>{bi({ en: "Estimated arrival", ar: "الوصول المتوقع" })}</span>
                  <span className="text-bone/70">{estimate}</span>
                </p>

                <div className="mt-8">
                  <label className="field-label" htmlFor="order-note">
                    {t("cart.notes")}
                  </label>
                  <textarea
                    id="order-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    maxLength={500}
                    placeholder={t("cart.notesPlaceholder")}
                    className="field resize-none !py-3 text-[12.5px]"
                  />
                  <p className="mt-1 text-end text-[9px] text-bone/55">{note.length}/500</p>
                </div>

                <label className="mt-4 flex cursor-pointer items-start gap-3 text-[11.5px] leading-relaxed text-bone/55">
                  <input
                    type="checkbox"
                    checked={form.whatsappOptIn}
                    onChange={(e) => set("whatsappOptIn", e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#c9ad8b]"
                  />
                  <span>{t("checkout.waOptIn")}</span>
                </label>

                <div className="mt-6 flex items-start gap-3 rounded-[4px] border border-bone/10 bg-bone/[0.02] p-4">
                  <span className="dot-live mt-1.5" />
                  <p className="text-[11.5px] leading-relaxed text-bone/70">
                    {bi({
                      en: "You'll get an SMS and an email with a tracking link as soon as the courier collects your order.",
                      ar: "هيوصلك رابط التتبع على الموبايل والإيميل أول ما المندوب يستلم الطلب.",
                    })}
                  </p>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="display text-[26px] md:text-[30px]">{t("checkout.paymentTitle")}</h2>
                <p className="mt-2 text-[12px] text-bone/65">
                  {bi({ en: "Choose how you'd like to pay.", ar: "اختر طريقة الدفع." })}
                </p>

                <div className={cx("mt-7 grid gap-2", DEMO ? "grid-cols-1" : "grid-cols-3")}>
                  {(
                    [
                      { key: "card", label: t("checkout.card"), icon: "card" },
                      { key: "wallet", label: t("checkout.wallet"), icon: "wallet" },
                      { key: "cod", label: t("checkout.codTab"), icon: "cash" },
                    ] as const
                  )
                    .filter((p) => !DEMO || p.key === "cod")
                    .map((p) => {
                    const active = form.payment === p.key;
                    return (
                      <button
                        type="button"
                        key={p.key}
                        onClick={() => set("payment", p.key)}
                        className={cx(
                          "pay-tab flex flex-col items-start gap-2 !p-3.5",
                          active && "text-bone"
                        )}
                        data-active={active}
                      >
                        {p.icon === "card" && (
                          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                            <rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.2" />
                            <path d="M2.5 9.5h19" stroke="currentColor" strokeWidth="1.2" />
                          </svg>
                        )}
                        {p.icon === "wallet" && (
                          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                            <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 16.5z" stroke="currentColor" strokeWidth="1.2" />
                            <path d="M15 12h5" stroke="currentColor" strokeWidth="1.2" />
                          </svg>
                        )}
                        {p.icon === "cash" && (
                          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                            <rect x="2.5" y="6" width="19" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" />
                            <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.2" />
                          </svg>
                        )}
                        <span className="text-[10.5px]">{p.label}</span>
                      </button>
                    );
                  })}
                </div>

                {form.payment === "card" && (
                  <div className="mt-6">
                    <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="field-label" htmlFor="cardNumber">{t("checkout.cardNumber")}</label>
                        <div className="relative">
                          <input
                            id="cardNumber"
                            className={cx("field card-field pe-16", errors.cardNumber && "field-error")}
                            value={form.cardNumber}
                            onChange={(e) =>
                              set(
                                "cardNumber",
                                e.target.value
                                  .replace(/\D/g, "")
                                  .slice(0, 16)
                                  .replace(/(.{4})/g, "$1 ")
                                  .trim()
                              )
                            }
                            placeholder="4242 4242 4242 4242"
                            inputMode="numeric"
                            autoComplete="cc-number"
                          />
                          {cardBrand && (
                            <span className="absolute end-0 top-1/2 -translate-y-1/2 rounded border border-bone/15 px-1.5 py-0.5 text-[7.5px] tracking-[0.1em] text-bone/50">
                              {cardBrand}
                            </span>
                          )}
                        </div>
                        {errors.cardNumber && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.cardNumber}</p>}
                      </div>
                      <div className="sm:col-span-2">
                        <label className="field-label" htmlFor="cardName">{t("checkout.cardName")}</label>
                        <input
                          id="cardName"
                          className={cx("field", errors.cardName && "field-error")}
                          value={form.cardName}
                          onChange={(e) => set("cardName", e.target.value)}
                          autoComplete="cc-name"
                        />
                        {errors.cardName && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.cardName}</p>}
                      </div>
                      <div>
                        <label className="field-label" htmlFor="exp">{t("checkout.expiry")}</label>
                        <input
                          id="exp"
                          className={cx("field card-field", errors.exp && "field-error")}
                          value={form.exp}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
                            set("exp", digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits);
                          }}
                          placeholder="MM / YY"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                        />
                        {errors.exp && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.exp}</p>}
                      </div>
                      <div>
                        <label className="field-label" htmlFor="cvc">{t("checkout.cvc")}</label>
                        <input
                          id="cvc"
                          className={cx("field card-field", errors.cvc && "field-error")}
                          value={form.cvc}
                          onChange={(e) => set("cvc", e.target.value.replace(/\D/g, "").slice(0, 4))}
                          placeholder="123"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                        />
                        {errors.cvc && <p className="mt-1 text-[10.5px] text-[#c17a63]">{errors.cvc}</p>}
                      </div>
                    </div>

                    {DEMO && (
                      <p className="mt-5 rounded-[3px] border border-dashed border-bone/20 px-4 py-3 text-[10.5px] leading-relaxed text-bone/65">
                        {t("checkout.demoNote")}
                      </p>
                    )}
                  </div>
                )}

                {form.payment === "wallet" && (
                  <div className="mt-6">
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { key: "vodafone", label: "Vodafone Cash" },
                        { key: "instapay", label: "InstaPay" },
                      ].map((w) => (
                        <button
                          type="button"
                          key={w.key}
                          onClick={() => set("wallet", w.key as "vodafone" | "instapay")}
                          className={cx(
                            "rounded-[3px] border p-4 text-start text-[11.5px] transition",
                            form.wallet === w.key ? "border-sand text-bone" : "border-bone/15 text-bone/55 hover:border-bone/35"
                          )}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-4 text-[11.5px] leading-relaxed text-bone/70">
                      {t("checkout.walletCopy")}
                    </p>
                    {DEMO && (
                      <p className="mt-3 rounded-[3px] border border-dashed border-bone/20 px-4 py-3 text-[10.5px] leading-relaxed text-bone/65">
                        {bi({
                          en: "Demo mode — wallet payment is simulated, no charge is made.",
                          ar: "وضع تجريبي — محفظة المحاكاة لا تخصم أي مبلغ.",
                        })}
                      </p>
                    )}
                  </div>
                )}

                {form.payment === "cod" && (
                  <p className="mt-6 rounded-[3px] border border-bone/12 bg-bone/[0.02] p-4 text-[11.5px] leading-relaxed text-bone/50">
                    {t("checkout.codCopy")}
                  </p>
                )}

                <div className="mt-6">
                  <label className="flex cursor-pointer items-start gap-3 text-[11px] leading-relaxed text-bone/70">
                    <input
                      id="agree"
                      type="checkbox"
                      checked={form.agree}
                      onChange={(e) => set("agree", e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#c9ad8b]"
                      aria-invalid={Boolean(errors.agree)}
                    />
                    <span>
                      {t("checkout.terms")}{" "}
                      <Link
                        href="/policies/terms"
                        className="text-bone/65 underline decoration-bone/20 underline-offset-3 transition hover:text-bone"
                      >
                        {t("footer.terms")}
                      </Link>
                      <span className="mx-1.5 text-bone/20">·</span>
                      <Link
                        href="/policies/returns"
                        className="text-bone/65 underline decoration-bone/20 underline-offset-3 transition hover:text-bone"
                      >
                        {t("footer.returns")}
                      </Link>
                    </span>
                  </label>
                  {errors.agree && <p className="mt-1 text-[10.5px] text-[#c17a63]">{t("checkout.requiredField")}</p>}
                </div>
              </div>
            )}

            {serverError && (
              <p className="mt-6 rounded-[3px] border border-[#b4543e]/40 bg-[#b4543e]/10 px-4 py-3 text-[11.5px] text-[#e0a08c]">
                {serverError}
              </p>
            )}

            {step === 3 && (
              <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-bone/60">
                <span>{t("product.secure")}</span>
                <span className="text-bone/15">·</span>
                <a
                  href={socialLinks.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-4 transition hover:text-bone"
                >
                  {bi({ en: "Need a hand? WhatsApp us", ar: "تحتاج مساعدة؟ راسلنا على واتساب" })}
                </a>
              </p>
            )}

            <div className="mt-10 flex items-center justify-between gap-4 border-t border-bone/10 pt-6">
              {step > 1 ? (
                <button type="button" onClick={() => goToStep(step - 1)} className="link-line text-bone/50">
                  {t("common.back")}
                </button>
              ) : (
                <Link href="/shop" className="link-line text-bone/50">
                  {t("cart.continue")}
                </Link>
              )}
              <button type="submit" disabled={placing} className="btn btn-bone min-w-[190px]">
                <span>
                  {step === 3
                    ? placing
                      ? t("checkout.placing")
                      : `${t("checkout.pay")} — ${formatEGP(grandTotal, lang)}`
                    : t("common.continue")}
                </span>
                <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
                  <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-[132px] lg:self-start">
            <div className="border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-bone/10 pb-4">
                <h2 className="text-[10px] tracking-[0.18em] uppercase">{t("checkout.summary")}</h2>
                <div className="flex items-center gap-3">
                  <span className="text-[9.5px] tracking-[0.1em] text-bone/65 uppercase">
                    {itemCount(totals.count, lang)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="text-[9px] tracking-[0.12em] text-sand/80 uppercase underline underline-offset-4 transition hover:text-sand"
                  >
                    {bi({ en: "Edit bag", ar: "تعديل السلة" })}
                  </button>
                </div>
              </div>

              <ul className="max-h-[280px] overflow-y-auto py-2">
                {items.map(({ line, product }) => {
                  const color = product.colors.find((c) => c.name.en === line.color) || product.colors[0];
                  return (
                    <li key={line.key} className="flex items-center gap-3 py-2.5">
                      <div className="relative h-[58px] w-[46px] shrink-0 overflow-hidden rounded-[2px]">
                        <ProductVisual product={product} color={color.hex} showMeta={false} className="h-full w-full" />
                        <span className="absolute -end-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-bone px-1 text-[8px] text-ink">
                          {line.qty}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="display truncate text-[13.5px]">{bi(product.name)}</p>
                        <p className="text-[9px] tracking-[0.1em] text-bone/60 uppercase">
                          {line.size} · {bi(color.name)}
                        </p>
                      </div>
                      <span className="num text-[11px] tabular-nums text-bone/70">
                        {formatEGP(product.price * line.qty, lang)}
                      </span>
                    </li>
                  );
                })}
              </ul>


              <div className="border-t border-bone/10 py-3">
                {promo ? (
                  <div className="flex items-center justify-between gap-3 text-[10.5px]">
                    <span className="flex items-center gap-2 text-bone/50">
                      <span className="rounded border border-sand/40 px-1.5 py-0.5 text-[8.5px] text-sand">{promo}</span>
                      {totals.promoError
                        ? totals.promoError === "min"
                          ? t("cart.promoMin")
                          : t("cart.promoInvalid")
                        : t("common.applied")}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removePromo();
                        setPromoMessage("");
                      }}
                      className="text-[9px] tracking-[0.1em] text-bone/65 uppercase underline underline-offset-4 hover:text-bone"
                    >
                      {t("common.remove")}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="field-label" htmlFor="checkout-promo">
                        {t("cart.promo")}
                      </label>
                      <input
                        id="checkout-promo"
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value.toUpperCase());
                          setPromoMessage("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter") return;
                          e.preventDefault();
                          applyPromoCode();
                        }}
                        placeholder={t("cart.promoPlaceholder")}
                        className="field card-field !py-2 text-[11.5px] tracking-[0.1em]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={applyPromoCode}
                      className="mb-px rounded-full border border-bone/20 px-4 py-2.5 text-[9px] tracking-[0.12em] text-bone/70 uppercase transition hover:border-sand hover:text-bone"
                    >
                      {t("common.apply")}
                    </button>
                  </div>
                )}
                {promoMessage && (
                  <p className="mt-2 text-[10px] text-[#c17a63]" role="alert">
                    {promoMessage}
                  </p>
                )}
              </div>

              {note.trim() && (
                <div className="border-t border-bone/10 py-3">
                  <p className="text-[9px] tracking-[0.14em] text-bone/55 uppercase">
                    {t("cart.notes")}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-bone/50">
                    {note}
                  </p>
                </div>
              )}

              <div className="space-y-1.5 border-t border-bone/10 py-4 text-[11px] text-bone/55">
                <div className="flex justify-between">
                  <span>{t("common.subtotal")}</span>
                  <span className="num tabular-nums text-bone/80">{formatEGP(totals.subtotal, lang)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t("common.shipping")}</span>
                  <span className="num tabular-nums">
                    {deliveryFee === 0 ? t("common.free") : formatEGP(deliveryFee, lang)}
                  </span>
                </div>
                {codFee > 0 && (
                  <div className="flex justify-between">
                    <span>{t("checkout.cod")}</span>
                    <span className="num tabular-nums">{formatEGP(codFee, lang)}</span>
                  </div>
                )}
                {totals.discount > 0 && !totals.promoError && (
                  <div className="flex justify-between text-sand">
                    <span>{t("common.discount")}</span>
                    <span className="num tabular-nums">−{formatEGP(totals.discount, lang)}</span>
                  </div>
                )}
              </div>

              <div className="flex items-baseline justify-between border-t border-bone/15 pt-4">
                <span className="text-[10px] tracking-[0.18em] uppercase">{t("common.total")}</span>
                <span className="num text-[22px] tabular-nums">{formatEGP(grandTotal, lang)}</span>
              </div>

              <p className="mt-3 flex items-center justify-between gap-3 text-[9.5px] tracking-[0.08em] text-bone/60">
                <span>{bi({ en: "Estimated arrival", ar: "الوصول المتوقع" })}</span>
                <span className="text-bone/55">{estimate}</span>
              </p>

              {!DEMO && (
                <div className="mt-5 flex flex-wrap items-center gap-1.5">
                  {["VISA", "MASTERCARD", "MEEZA", "INSTAPAY"].map((m) => (
                    <span key={m} className="rounded border border-bone/12 px-1.5 py-1 text-[7px] tracking-[0.1em] text-bone/55">
                      {m}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between px-1 text-[10px] text-bone/60">
              <span>{t("product.secure")}</span>
              <a href={socialLinks.whatsappUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-bone">
                {t("success.contact")}
              </a>
            </div>
          </aside>
        </form>
      </div>
    </section>
  );
}
