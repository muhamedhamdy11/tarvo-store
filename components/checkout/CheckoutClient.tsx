"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/i18n";
import { formatEGP, cx, itemCount, localizedNumber } from "@/lib/format";
import { resolveSocialLinks, BRAND } from "@/lib/data";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { track } from "@/lib/analytics";
import { deliveryEstimate } from "@/lib/delivery";
import { manualWallet } from "@/lib/manual-wallet";
import { minZoneRate, shippingForGovernorate, shippingZoneFor } from "@/lib/shipping";
import { isValidEgyptPhone, normalizePhone } from "@/lib/orders/phone";
import {
  addRecentOrder,
  clearDetails,
  loadDetails,
  saveDetails,
} from "@/lib/checkout-storage";
import { ProductVisual } from "../ProductVisual";
import { Mark } from "../Logo";
import { toWesternDigits } from "@/lib/digits";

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
    promoMinFor,
    removePromo,
    note,
    setNote,
    clear,
    hydrated,
    setOpen: setCartOpen,
  } = useCart();
  const { settings, promos = [], payment } = useCatalogMeta();
  const manualInfo = manualWallet(settings);
  // Server-resolved availability: online Paymob wallet only when Paymob mode
  // is on with keys configured; otherwise the manual Etisalat Cash transfer
  // when the owner enabled a wallet number. COD is always offered.
  const onlineWallet = payment?.onlineWallet === true;
  const manualActive = manualInfo.active;
  const walletAvailable = onlineWallet || manualActive;
  const paused = settings?.orderingPaused === true;
  const socialLinks = resolveSocialLinks(settings);
  const catalog = useCatalog();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [walletCopied, setWalletCopied] = useState(false);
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
    // Standard delivery only: 1–3 working days in Cairo & Giza, 3–5 elsewhere.
    delivery: "standard" as const,
    // Cash on delivery is the default; mobile wallet is the only online method
    // and unlocks once the gateway is configured. No cards, at first.
    payment: "cod" as "wallet" | "cod",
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

  // Abandoned-cart lead: once valid contact details are entered (and the
  // bag has items), quietly notify the owner so they can follow up. Sent
  // once per phone+email per mount — the server validates everything.
  const leadSentFor = useRef("");
  useEffect(() => {
    const email = form.email.trim().toLowerCase();
    if (!isValidEgyptPhone(form.phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return;
    if (!items.length) return;
    const key = `${normalizePhone(form.phone)}|${email}`;
    if (leadSentFor.current === key) return;
    const timer = window.setTimeout(() => {
      leadSentFor.current = key;
      const leadItems = items.slice(0, 12).map((it) => ({
        nameAr: it.product.name.ar,
        nameEn: it.product.name.en,
        qty: it.line.qty,
        price: it.product.price,
      }));
      const total = leadItems.reduce((s, i) => s + i.price * i.qty, 0);
      fetch("/api/cart/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone: form.phone, email, items: leadItems, total }),
      }).catch(() => undefined);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [form.phone, form.email, items]);

  const zoneKnown = shippingZoneFor(form.governorate) !== null;
  // Before a governorate is picked there is no exact fee yet — show the
  // cheapest zone as a "from" estimate instead of the legacy flat fee.
  const deliveryFee =
    (settings?.freeShippingThreshold ?? 0) > 0 &&
    totals.subtotal >= (settings?.freeShippingThreshold ?? 0)
      ? 0
      : zoneKnown
        ? shippingForGovernorate(settings, form.governorate, totals.subtotal)
        : minZoneRate(settings);
  const codFee = form.payment === "cod" ? settings?.codFee ?? BRAND.codFee : 0;
  const grandTotal = Math.max(0, totals.subtotal - totals.discount + deliveryFee + codFee);
  // Next tier of the multi-piece offer (e.g. SET15 at 3 pieces), only while
  // nothing is applied yet.
  const nextTier =
    !promo && !totals.promoError
      ? promos
          .filter(
            (p) =>
              p.active &&
              (p.minItems ?? 0) > totals.count &&
              (p.amount || p.percent) &&
              !(p.expiresAt && Date.parse(p.expiresAt) < Date.now())
          )
          .sort((a, b) => (a.minItems ?? 0) - (b.minItems ?? 0))[0]
      : undefined;
  const tierNudge = nextTier
    ? bi({
        en: `Add ${localizedNumber((nextTier.minItems ?? 0) - totals.count, lang)} more and unlock ${
          nextTier.amount
            ? formatEGP(nextTier.amount, lang)
            : `${localizedNumber(nextTier.percent ?? 0, lang)}%`
        } off (code ${nextTier.code}).`,
        ar: `ضيف ${localizedNumber((nextTier.minItems ?? 0) - totals.count, lang)} كمان وهتفتح خصم ${
          nextTier.amount
            ? formatEGP(nextTier.amount, lang)
            : `${localizedNumber(nextTier.percent ?? 0, lang)}%`
        } (كود ${nextTier.code}).`,
      })
    : "";
  const promoErrorText = (kind: "invalid" | "min" | null, min?: number | null) =>
    kind === "min"
      ? t("cart.promoMin").replace(
          "{count}",
          localizedNumber(min ?? totals.promoMinItems ?? 3, lang)
        )
      : t("cart.promoInvalid");
  const estimate = deliveryEstimate("standard", form.governorate, lang).label;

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
    if (!form.email.trim()) e.email = t("checkout.requiredField");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()))
      e.email = t("checkout.emailBad");
    if (!form.phone.trim()) e.phone = t("checkout.requiredField");
    else if (!isValidEgyptPhone(form.phone)) e.phone = t("checkout.phoneBad");
    if (!form.address.trim()) e.address = t("checkout.requiredField");
    if (!form.city.trim()) e.city = t("checkout.requiredField");
    if (!form.governorate) e.governorate = t("checkout.requiredField");
    if (form.postal.trim() && !/^\d{5}$/.test(toWesternDigits(form.postal.trim())))
      e.postal = bi({ en: "Egyptian postal codes are 5 digits.", ar: "الرمز البريدي المصري يتكون من 5 أرقام." });
    setErrors(e);
    if (Object.keys(e).length > 0) focusFirstError(e);
    return Object.keys(e).length === 0;
  };

  const validateStep3 = () => {
    const e: Errors = {};
    if (!form.agree) e.agree = t("checkout.agreeRequired");
    setErrors(e);
    if (Object.keys(e).length > 0) focusFirstError(e);
    return Object.keys(e).length === 0;
  };

  const goToStep = (nextStep: number) => {
    setStep(nextStep);
    setServerError("");
    setPromoMessage("");
  };

  const copyWalletNumber = async () => {
    if (!manualInfo.number) return;
    try {
      await navigator.clipboard.writeText(manualInfo.number);
      setWalletCopied(true);
      window.setTimeout(() => setWalletCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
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
      setPromoMessage(promoErrorText(totals.promoError));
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
        delivery: "standard",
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
          delivery: "standard",
          payment: form.payment,
          promo,
          note,
          lang,
          whatsappOptIn: form.whatsappOptIn,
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
        mode:
          data.mode ||
          (onlineWallet ? "paymob" : form.payment === "cod" ? "cod" : "manual"),
        email: form.email,
        payment: form.payment,
        delivery: "standard",
        deliveryFee,
        subtotal: totals.subtotal,
        discount: totals.discount,
        codFee,
        emailed: Boolean(data.emailed),
        createdAt: data.snapshot?.createdAt,
        governorate: form.governorate,
        customerFirst: form.first.trim(),
        ...(data.mode === "manual"
          ? { walletNumber: manualInfo.number, walletName: manualInfo.name }
          : {}),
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
        `/checkout/success?order=${data.orderId}${data.mode === "manual" ? "&wallet=manual" : ""}`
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
          ? promoErrorText("min", promoMinFor(promoInput))
          : promoErrorText("invalid")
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
          <div className="mt-14 grid w-full max-w-3xl grid-cols-2 gap-x-3 gap-y-6 text-start sm:grid-cols-3 sm:gap-4">
            {catalog.slice(0, 3).map((p) => (
              <Link key={p.id} href={`/product/${p.slug}`} className="group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.image}
                  alt={bi(p.name)}
                  className="aspect-[4/5] w-full rounded-[2px] object-cover transition group-hover:opacity-85"
                />
                <p className="mt-2 text-[11.5px] leading-snug text-bone/80">{bi(p.name)}</p>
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

  if (paused) {
    return (
      <section className="wrap flex min-h-[78vh] flex-col items-center justify-center pt-[132px] text-center">
        <Mark className="h-14 w-14 text-sand/50" />
        <h1 className="display mt-6 text-[clamp(2rem,5vw,3.2rem)]">
          {bi({ en: "Orders are paused for now.", ar: "استقبال الأوردرات الجديدة متوقف مؤقتًا." })}
        </h1>
        <p className="mt-3 max-w-md text-[13px] leading-relaxed text-bone/70">
          {bi({
            en: "We've paused new orders for a short while and we'll be back soon. Your bag is still saved on this device — or message us on WhatsApp and we'll help.",
            ar: "وقفنا استقبال الأوردرات الجديدة شوية وهنرجع قريب. السلة لسه محفوظة عندك على الجهاز — أو كلمنا على واتساب وهنساعدك.",
          })}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/shop" className="btn btn-bone">
            <span>{t("cart.continue")}</span>
          </Link>
          <a
            href={socialLinks.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[#25D366]/55 px-5 py-3 text-[11px] font-medium tracking-[0.08em] text-[#8fe6b0] uppercase transition hover:bg-[#25D366] hover:text-white"
          >
            {lang === "ar" ? "واتساب" : "WhatsApp"}
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="pb-36 pt-[132px] md:pt-[148px] lg:pb-24">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-bone/10 pb-6">
          <div>
            <Link
              href="/shop"
              className="mb-4 inline-flex items-center gap-2 py-1.5 text-[9.5px] tracking-[0.16em] text-bone/65 uppercase transition hover:text-bone"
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
            <p className="text-[9px] tracking-[0.14em] text-bone/60 uppercase">
              {bi({ en: "Secure connection", ar: "اتصال آمن" })}
            </p>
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
                      className="inline-block py-1.5 text-[9.5px] tracking-[0.14em] text-sand uppercase underline underline-offset-4"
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
                  {bi({
                    en: "One straightforward delivery option: 1–3 working days in Cairo & Giza, 3–5 working days across the rest of Egypt. Some remote areas may take a day or two extra.",
                    ar: "طريقة توصيل واحدة واضحة: ‎1–3‎ أيام عمل في القاهرة والجيزة، و‎3–5‎ أيام عمل في باقي محافظات مصر. بعض المناطق البعيدة ممكن تاخد يوم أو يومين زيادة.",
                  })}
                </p>

                <div className="mt-8 flex w-full items-center gap-4 rounded-[4px] border border-sand bg-sand/[0.06] p-4 text-start md:p-5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-sand">
                    <span className="h-2.5 w-2.5 rounded-full bg-sand" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-[13px]">{t("checkout.standard")}</span>
                    <span className="mt-0.5 block text-[10px] tracking-[0.04em] text-bone/65">
                      {t("checkout.standardTime")}
                    </span>
                  </span>
                  <span className="num text-[12px] tabular-nums text-bone/70">
                    {deliveryFee === 0 ? t("common.free") : formatEGP(deliveryFee, lang)}
                  </span>
                </div>

                <p className="mt-2 text-[9.5px] leading-relaxed text-bone/65">
                  {form.governorate
                    ? (settings?.freeShippingThreshold ?? 0) > 0
                      ? bi({
                          en: `Delivery fee by governorate (free over ${formatEGP(settings!.freeShippingThreshold!, lang)}).`,
                          ar: `سعر التوصيل حسب المحافظة (ومجاني فوق ${formatEGP(settings!.freeShippingThreshold!, lang)}).`,
                        })
                      : bi({
                          en: "Delivery fee by governorate.",
                          ar: "سعر التوصيل حسب المحافظة.",
                        })
                    : bi({
                        en: "Pick your governorate to see the exact delivery fee.",
                        ar: "اختار محافظتك عشان يظهر سعر التوصيل بالظبط.",
                      })}
                </p>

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
                      en: "You can follow every step of your order anytime from the Track Order page.",
                      ar: "تقدر تتابع كل خطوة في طلبك في أي وقت من صفحة «تابع طلبك».",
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

                <div className={cx("mt-7 grid gap-2", walletAvailable ? "grid-cols-2" : "grid-cols-1")}>
                  {(
                    [
                      {
                        key: "wallet",
                        label: onlineWallet ? t("checkout.wallet") : t("checkout.walletManual"),
                        icon: "wallet",
                      },
                      { key: "cod", label: t("checkout.codTab"), icon: "cash" },
                    ] as const
                  )
                    .filter((p) => walletAvailable || p.key === "cod")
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

                {form.payment === "wallet" && onlineWallet && (
                  <p className="mt-6 rounded-[3px] border border-bone/12 bg-bone/[0.02] p-4 text-[11.5px] leading-relaxed text-bone/65">
                    {t("checkout.walletCopy")}
                  </p>
                )}

                {form.payment === "wallet" && !onlineWallet && manualActive && (
                  <div className="mt-6 rounded-[3px] border border-[#c9ad8b]/35 bg-[#c9ad8b]/[0.06] p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[9px] tracking-[0.16em] text-bone/55 uppercase">
                          {t("checkout.manualWalletNumber")}
                        </p>
                        <p
                          dir="ltr"
                          className="num mt-1 text-start text-[20px] tabular-nums tracking-[0.08em] text-sand"
                        >
                          {manualInfo.number}
                        </p>
                        {manualInfo.name && (
                          <p className="mt-1 text-[10.5px] text-bone/60">
                            {t("checkout.manualWalletName")}: {manualInfo.name}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => void copyWalletNumber()}
                        className="rounded-full border border-bone/20 px-4 py-2 text-[10px] tracking-[0.1em] text-bone/80 uppercase transition hover:border-sand hover:text-sand"
                      >
                        {walletCopied ? t("checkout.copied") : t("checkout.copy")}
                      </button>
                    </div>
                    <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-bone/10 pt-3">
                      <span className="text-[10px] tracking-[0.1em] text-bone/60 uppercase">
                        {t("checkout.manualWalletAmount")}
                      </span>
                      <span className="num text-[17px] tabular-nums text-bone">
                        {formatEGP(grandTotal, lang)}
                      </span>
                    </div>
                    <ol className="mt-4 list-inside list-decimal space-y-2 text-[11.5px] leading-relaxed text-bone/70">
                      <li>{t("checkout.manualWalletStep1")}</li>
                      <li>{t("checkout.manualWalletStep2")}</li>
                      <li>{t("checkout.manualWalletStep3")}</li>
                    </ol>
                    <p className="mt-3 border-t border-bone/10 pt-3 text-[10.5px] leading-relaxed text-bone/55">
                      {t("checkout.manualWalletNote")}
                    </p>
                  </div>
                )}

                {form.payment === "cod" && (
                  <p className="mt-6 rounded-[3px] border border-bone/12 bg-bone/[0.02] p-4 text-[11.5px] leading-relaxed text-bone/70">
                    {t("checkout.codCopy").replace("{fee}", formatEGP(codFee, lang))}
                  </p>
                )}

                <div className="mt-6 rounded-[3px] border border-bone/12 bg-bone/[0.02] p-4">
                  <p className="text-[9px] tracking-[0.16em] text-bone/55 uppercase">
                    {bi({ en: "Review your order", ar: "راجع طلبك" })}
                  </p>
                  <dl className="mt-3 space-y-1.5 text-[11px] leading-relaxed">
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-bone/70">
                        {t("checkout.first")} {t("checkout.last")}
                      </dt>
                      <dd className="truncate text-bone/80">
                        {form.first} {form.last}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-bone/70">{t("checkout.phone")}</dt>
                      <dd dir="ltr" className="num text-bone/80">{form.phone}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-bone/70">{t("checkout.address")}</dt>
                      <dd className="text-end text-bone/80" dir="auto">
                        {form.address}
                        {(() => {
                          const gov = GOVERNORATES.find((g) => g.en === form.governorate);
                          const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, " ");
                          const cityIsGovernorate =
                            !!gov &&
                            !!form.city.trim() &&
                            [gov.en, gov.ar].some((n) => norm(n) === norm(form.city));
                          return (
                            <>
                              {form.city && !cityIsGovernorate ? `، ${form.city}` : ""}
                              {gov ? `، ${bi(gov)}` : ""}
                            </>
                          );
                        })()}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-bone/70">{bi({ en: "Payment", ar: "الدفع" })}</dt>
                      <dd className="text-bone/80">
                        {form.payment === "cod"
                          ? t("checkout.codTab")
                          : onlineWallet
                            ? t("checkout.wallet")
                            : t("checkout.walletManual")}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 border-t border-bone/10 pt-2.5">
                      <dt className="text-[9px] tracking-[0.16em] text-bone/55 uppercase">
                        {t("common.total")}
                      </dt>
                      <dd className="num text-[18px] tabular-nums text-sand">
                        {formatEGP(grandTotal, lang)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6">
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-[6px] text-[11px] leading-relaxed text-bone/70 ${
                      errors.agree ? "outline outline-1 outline-offset-4 outline-[#c17a63]/60" : ""
                    }`}
                  >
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
                      <span className="mx-1.5 text-bone/65" aria-hidden>·</span>
                      <Link
                        href="/policies/returns"
                        className="text-bone/65 underline decoration-bone/20 underline-offset-3 transition hover:text-bone"
                      >
                        {t("footer.returns")}
                      </Link>
                    </span>
                  </label>
                  {errors.agree && <p className="mt-1 text-[10.5px] text-[#c17a63]">{t("checkout.agreeRequired")}</p>}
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
                <span className="text-bone/65" aria-hidden>·</span>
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
                <button type="button" onClick={() => goToStep(step - 1)} className="link-line text-bone/70">
                  {t("common.back")}
                </button>
              ) : (
                <Link href="/shop" className="link-line text-bone/70">
                  {t("cart.continue")}
                </Link>
              )}
              <button type="submit" disabled={placing} className="btn btn-bone min-w-[190px]">
                <span>
                  {step === 3
                    ? placing
                      ? t("checkout.placing")
                      : `${
                          !onlineWallet || form.payment === "cod"
                            ? t("checkout.pay")
                            : t("checkout.continuePay")
                        } — ${formatEGP(grandTotal, lang)}`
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
                    className="inline-block py-1.5 text-[9px] tracking-[0.12em] text-sand/80 uppercase underline underline-offset-4 transition hover:text-sand"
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
                        <span className="absolute -end-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-bone px-1 text-[9px] text-ink">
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
                    <span className="flex items-center gap-2 text-bone/65">
                      <span className="rounded border border-sand/40 px-1.5 py-0.5 text-[9.5px] text-sand">{promo}</span>
                      {totals.promoError
                        ? promoErrorText(totals.promoError)
                        : t("common.applied")}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removePromo();
                        setPromoMessage("");
                      }}
                      className="inline-block py-1.5 text-[9px] tracking-[0.1em] text-bone/65 uppercase underline underline-offset-4 hover:text-bone"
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
                  <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-bone/65">
                    {note}
                  </p>
                </div>
              )}

              {tierNudge && (
                <div className="mb-3 flex items-start gap-2.5 rounded-[3px] border border-sand/25 bg-sand/[0.05] px-3 py-2.5 text-[10.5px] leading-relaxed text-sand/90">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sand" aria-hidden />
                  <span>{tierNudge}</span>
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
                    {deliveryFee === 0 ? (
                      t("common.free")
                    ) : (
                      <>
                        {!zoneKnown && (lang === "ar" ? "من " : "from ")}
                        {formatEGP(deliveryFee, lang)}
                      </>
                    )}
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

              {onlineWallet ? (
                <div className="mt-5 flex flex-wrap items-center gap-1.5">
                  {["VODAFONE CASH", "ORANGE CASH", "ETISALAT CASH", "WE PAY"].map((m) => (
                    <span key={m} className="rounded border border-bone/12 px-1.5 py-1 text-[7px] tracking-[0.1em] text-bone/55">
                      {m}
                    </span>
                  ))}
                </div>
              ) : manualActive ? (
                <div className="mt-5 flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-bone/12 px-1.5 py-1 text-[7px] tracking-[0.1em] text-bone/55">
                    ETISALAT CASH
                  </span>
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex items-center justify-between px-1 text-[10px] text-bone/60">
              <span>{t("product.secure")}</span>
              <a href={socialLinks.whatsappUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-bone">
                {t("success.contact")}
              </a>
            </div>
          </aside>

          {/* Mobile sticky action bar — total + primary action always visible */}
          {items.length > 0 && (
            <div
              className="bottom-dock fixed inset-x-0 bottom-0 z-40 border-t border-bone/10 bg-ink/92 px-4 py-3 backdrop-blur-xl lg:hidden"
              style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[9px] tracking-[0.16em] text-bone/70 uppercase">
                    {t("common.total")}
                  </p>
                  <p className="num text-[15px] leading-tight tabular-nums">
                    {formatEGP(grandTotal, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => next()}
                  disabled={placing}
                  className="btn btn-bone min-h-11 min-w-[170px]"
                >
                  <span>
                    {step === 3
                      ? placing
                        ? t("checkout.placing")
                        : !onlineWallet || form.payment === "cod"
                          ? t("checkout.pay")
                          : t("checkout.continuePay")
                      : t("common.continue")}
                  </span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
