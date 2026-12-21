"use client";

import { useEffect, useState } from "react";

/**
 * Accessibility skip link that follows the visitor's saved language.
 * Reads the cookie/localStorage directly (no context) so it also works on
 * the global not-found page, which renders outside the app Providers, and
 * watches <html lang> so it updates when the visitor flips the language.
 */
export function SkipLink() {
  const [lang, setLang] = useState<"ar" | "en">("ar");

  useEffect(() => {
    let saved: "ar" | "en" | null = null;
    try {
      const match = document.cookie.match(/(?:^|;\s*)tarvo_lang=(en|ar)\b/);
      if (match) saved = match[1] as "ar" | "en";
      else {
        const ls = localStorage.getItem("tarvo_lang");
        if (ls === "en" || ls === "ar") saved = ls;
      }
    } catch {
      /* storage unavailable */
    }
    if (saved) setLang(saved);

    const el = document.documentElement;
    const sync = () => setLang(el.lang === "en" ? "en" : "ar");
    const observer = new MutationObserver(sync);
    observer.observe(el, { attributes: true, attributeFilter: ["lang"] });
    return () => observer.disconnect();
  }, []);

  return (
    <a href="#main" className="skip-link">
      {lang === "ar" ? "تجاوز إلى المحتوى" : "Skip to content"}
    </a>
  );
}
