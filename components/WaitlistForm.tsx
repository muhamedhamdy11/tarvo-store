"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";

/**
 * Drop 002 waitlist mini-form (email or WhatsApp number → owner bell via
 * /api/waitlist). `tone="light"` is for bone/paper sections.
 */
export function WaitlistForm({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { lang } = useLang();
  const ar = lang === "ar";
  const light = tone === "light";
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "sending" || state === "done") return;
    setState("sending");
    try {
      const r = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contact }),
      });
      if (!r.ok) throw new Error("bad");
      setState("done");
    } catch {
      setState("error");
    }
  };

  if (state === "done") {
    return (
      <p className={`mt-4 text-[12px] leading-relaxed ${light ? "text-[#8a6a3b]" : "text-sand"}`}>
        ✓{" "}
        {ar
          ? "تمام! سجلناك في قائمة انتظار Drop 002 — هنبلغك أول ما يقرب."
          : "You're on the Drop 002 waitlist — we'll let you know first."}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-5">
      <p
        className={`text-[10px] tracking-[0.16em] uppercase ${light ? "text-ink/70" : "text-bone/70"}`}
      >
        {ar ? "قائمة انتظار Drop 002" : "Drop 002 waitlist"}
      </p>
      <div className="mt-2.5 flex max-w-md items-center gap-3">
        <input
          value={contact}
          onChange={(e) => {
            setContact(e.target.value);
            if (state === "error") setState("idle");
          }}
          placeholder={ar ? "إيميل أو رقم واتساب" : "Email or WhatsApp number"}
          aria-label={ar ? "الإيميل أو رقم الواتساب" : "Email or WhatsApp number"}
          className={`min-w-0 flex-1 border-b bg-transparent py-2.5 text-[13px] focus:outline-none ${
            light
              ? "border-ink/25 text-ink placeholder:text-ink/45 focus:border-ink"
              : "border-bone/25 text-bone placeholder:text-bone/50 focus:border-sand"
          }`}
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className={`min-h-11 shrink-0 rounded-full border px-5 text-[10px] font-medium tracking-[0.14em] uppercase transition ${
            light
              ? "border-ink/30 text-ink hover:bg-ink hover:text-bone"
              : "border-bone/25 text-bone hover:border-sand hover:text-sand"
          }`}
        >
          {state === "sending" ? (ar ? "بيتبعت…" : "Sending…") : ar ? "سجلني" : "Notify me"}
        </button>
      </div>
      {state === "error" && (
        <p className="mt-2 text-[11px] text-[#e0a08c]">
          {ar
            ? "اكتب إيميل صحيح أو رقم موبايل مصري صحيح."
            : "Enter a valid email or Egyptian mobile number."}
        </p>
      )}
    </form>
  );
}
