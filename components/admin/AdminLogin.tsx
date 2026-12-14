"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";

export function AdminLogin({ lang }: { lang: AdminLang }) {
  const c = ADMIN_COPY[lang];
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.refresh();
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.code === "rate" ? c.rate : c.wrong);
    } catch {
      setError(c.wrong);
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-md">
      <p className="eyebrow">
        <span className="dot-live" />
        {c.studio}
      </p>
      <h1 className="display mt-4 text-[clamp(2rem,5vw,3rem)]">{c.restricted}</h1>

      <form onSubmit={submit} className="mt-10">
        <label htmlFor="admin-password" className="field-label">
          {c.password}
        </label>
        <input
          id="admin-password"
          type="password"
          className="field"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          autoFocus
        />
        {error && (
          <p className="mt-3 text-[11px] text-[#e0a08c]">{error}</p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <button
            type="submit"
            disabled={busy || !password}
            className="btn btn-bone min-w-[150px]"
          >
            <span>{busy ? c.signingIn : c.signIn}</span>
          </button>
          <a
            href="/"
            className="text-[10px] tracking-[0.14em] text-bone/65 uppercase underline underline-offset-4 transition hover:text-bone"
          >
            {c.back}
          </a>
        </div>
      </form>
    </div>
  );
}
