"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { Turnstile } from "@/components/security/Turnstile";
import { isValidEgyptPhone } from "@/lib/orders/phone";

export function ContactForm() {
  const { lang } = useLang();
  const ar = lang === "ar";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const [phoneError, setPhoneError] = useState(false);
  const [company, setCompany] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Same rule the checkout uses: an Egyptian mobile, not any digits.
    if (!isValidEgyptPhone(phone)) {
      setPhoneError(true);
      return;
    }
    setPhoneError(false);
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, message, company, turnstileToken }),
      });
      if (!res.ok) throw new Error("failed");
      setSent(true);
      setName("");
      setPhone("");
      setMessage("");
    } catch {
      setError(true);
    }
    setBusy(false);
  };

  return (
    <div className="mt-16 border-t border-bone/10 pt-10">
      <p className="eyebrow mb-3">
        <span className="dot-live" />
        {ar ? "تواصل معنا" : "Contact us"}
      </p>
      <h2 className="display text-[clamp(1.6rem,4vw,2.4rem)]">
        {ar ? "عندك شكوى أو استفسار؟" : "Complaint or question?"}
      </h2>
      <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-bone/70">
        {ar
          ? "اكتب رسالتك وهنرد عليك على الرقم اللي هتسيبه، أو كلّمنا على واتساب في أي وقت."
          : "Write your message and we will reply on the number you leave. Or message us on WhatsApp anytime."}
      </p>

      {sent ? (
        <p className="mt-6 max-w-lg rounded-[3px] border border-sand/40 bg-sand/10 px-4 py-3 text-[12px] text-sand">
          {ar ? "تم استلام رسالتك — سنرد عليك قريبًا." : "Message received — we will reply soon."}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 grid max-w-xl gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">{ar ? "الاسم" : "Name"}</span>
              <input
                className="field"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </label>
            <label className="block">
              <span className="field-label">{ar ? "رقم الهاتف" : "Phone"}</span>
              <input
                className="field"
                required
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                dir="ltr"
                placeholder="01xxxxxxxxx"
              />
            </label>
          </div>
          <label className="block">
            <span className="field-label">{ar ? "رسالتك" : "Your message"}</span>
            <textarea
              className="field resize-none"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={ar ? "اكتب تفاصيل الشكوى أو الاستفسار…" : "Describe your complaint or question…"}
            />
          </label>
          <input
            type="text"
            name="company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="pointer-events-none absolute h-0 w-0 opacity-0"
          />
          <Turnstile onToken={setTurnstileToken} />
          {phoneError && (
            <p className="text-[11.5px] text-[#e0a08c]">
              {ar
                ? "اكتب رقم موبايل مصري صحيح (11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015)."
                : "Enter a valid Egyptian mobile number (11 digits starting 010, 011, 012 or 015)."}
            </p>
          )}
          {error && (
            <p className="text-[11.5px] text-[#e0a08c]">
              {ar
                ? "مقدرناش نبعت. راجع البيانات وجرّب تاني، أو كلّمنا على واتساب."
                : "Could not send. Check your details and try again, or message us on WhatsApp."}
            </p>
          )}
          <button type="submit" disabled={busy} className={cx("btn btn-bone w-fit", busy && "opacity-60")}>
            <span>{busy ? (ar ? "بنبعت…" : "Sending…") : ar ? "ابعت الرسالة" : "Send message"}</span>
          </button>
        </form>
      )}
    </div>
  );
}
