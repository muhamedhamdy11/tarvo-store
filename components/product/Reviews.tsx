"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { cx, localizedNumber } from "@/lib/format";

type Review = {
  id: string;
  name: string;
  rating: number;
  text: string;
  verified: boolean;
  createdAt: string;
};

function Stars({ value, className = "h-3.5 w-3.5" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          viewBox="0 0 24 24"
          className={cx(className, n <= Math.round(value) ? "fill-sand text-sand" : "fill-none text-bone/55")}
          aria-hidden
        >
          <path
            d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1L7.3 14 2.5 9.4l6.6-.9L12 2.5Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

export function Reviews({ productId }: { productId: string }) {
  const { t, bi, lang } = useLang();
  const { push } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avg, setAvg] = useState(0);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState("");
  const [showVerify, setShowVerify] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const load = async () => {
    try {
      const res = await fetch(
        `/api/reviews?productId=${encodeURIComponent(productId)}`
      );
      const data = (await res.json().catch(() => null)) as {
        reviews?: Review[];
        avg?: number;
      } | null;
      if (res.ok && data?.reviews) {
        setReviews(data.reviews);
        setAvg(data.avg ?? 0);
      }
    } catch {
      /* reviews are decorative if the API is down */
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  // Arriving from the automatic review-invite email: pre-fill the verified
  // order number and email so the review publishes with a Verified badge.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reviewOrder = params.get("reviewOrder");
    const reviewEmail = params.get("reviewEmail");
    if (reviewOrder) {
      setOrderId(reviewOrder.toUpperCase());
      setShowVerify(true);
    }
    if (reviewEmail) setEmail(reviewEmail);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !name.trim() || !text.trim()) return;
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          name: name.trim(),
          text: text.trim(),
          rating,
          lang,
          orderId: orderId.trim() || undefined,
          email: email.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        published?: boolean;
      } | null;
      if (!res.ok || !data?.ok) {
        setNote(t("reviews.error"));
      } else if (data.published) {
        setNote(t("reviews.published"));
        setText("");
        setOrderId("");
        setEmail("");
        await load();
        push(t("reviews.published"));
      } else {
        setNote(t("reviews.pending"));
        setText("");
      }
    } catch {
      setNote(t("reviews.error"));
    }
    setBusy(false);
  };

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Cairo",
    }).format(new Date(iso));

  return (
    <section id="reviews" className="mt-20 border-t border-bone/10 pt-12 md:mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="display text-h3">{t("reviews.title")}</h2>
        {reviews.length > 0 && (
          <div className="flex items-center gap-2">
            <Stars value={avg} className="h-4 w-4" />
            <span className="num text-[13px] tabular-nums text-bone/70">
              {localizedNumber(Number(avg.toFixed(1)), lang)} · {localizedNumber(reviews.length, lang)}
            </span>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="mt-6">
          <p className="text-[12.5px] leading-relaxed text-bone/70">{t("reviews.empty")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[t("checkout.cod"), t("footer.returns"), t("home.barShip")].map((label) => (
              <span
                key={label}
                className="rounded-full border border-bone/15 px-3.5 py-1.5 text-[10.5px] text-bone/65"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-bone/8 border-y border-bone/10">
          {reviews.map((r) => (
            <li key={r.id} className="py-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-[12.5px] text-bone/85">{r.name}</span>
                <Stars value={r.rating} />
                {r.verified && (
                  <span className="rounded-full border border-sand/40 px-2 py-0.5 text-[9.5px] tracking-[0.1em] text-sand uppercase">
                    {t("reviews.verified")}
                  </span>
                )}
                <span className="text-[10px] text-bone/55">{fmtDate(r.createdAt)}</span>
              </div>
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-bone/65">
                {r.text}
              </p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="mt-10 max-w-xl border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
        <p className="text-[11px] tracking-[0.16em] text-bone/70 uppercase">
          {t("reviews.write")}
        </p>
        <div className="mt-4 flex items-center gap-1.5" role="radiogroup" aria-label={t("reviews.rating")}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              onClick={() => setRating(n)}
              className="p-1.5"
              aria-label={`${n}`}
            >
              <svg
                viewBox="0 0 24 24"
                className={cx("h-6 w-6", n <= rating ? "fill-sand text-sand" : "fill-none text-bone/55")}
                aria-hidden
              >
                <path
                  d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1L7.3 14 2.5 9.4l6.6-.9L12 2.5Z"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ))}
        </div>
        <input
          className="field mt-4"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("reviews.name")}
          required
          maxLength={60}
          autoComplete="name"
        />
        <textarea
          className="field mt-3 min-h-[90px] resize-none"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("reviews.text")}
          required
          maxLength={600}
        />
        <button
          type="button"
          onClick={() => setShowVerify((v) => !v)}
          className="mt-2 inline-block py-1.5 text-[10.5px] text-bone/70 underline underline-offset-4 transition hover:text-bone"
        >
          {t("reviews.verifyHint")}
        </button>
        {showVerify && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input
              className="field"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value.toUpperCase())}
              placeholder={t("track.order")}
              dir="ltr"
              autoComplete="off"
            />
            <input
              className="field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("track.email")}
              dir="ltr"
              type="email"
              autoComplete="email"
            />
          </div>
        )}
        {note && <p className="mt-3 text-[11.5px] text-sand">{note}</p>}
        <button type="submit" disabled={busy} className="btn btn-outline mt-5 min-w-[170px]">
          <span>{busy ? t("reviews.sending") : t("reviews.submit")}</span>
        </button>
        <p className="mt-3 text-[10px] text-bone/55">{bi({ en: "Bought this piece? Open the link below and add your order number and email — the review then publishes instantly with a verified badge.", ar: "اشتريت القطعة دي؟ اضغط اللينك اللي تحت وضيف رقم طلبك وإيميلك — ساعتها التقييم بيظهر فورًا وبعلامة موثّق." })}</p>
      </form>
    </section>
  );
}
