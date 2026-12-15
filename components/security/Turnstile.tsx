"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          callback?: (token: string) => void;
          "error-callback"?: () => void;
        }
      ) => string;
    };
    __tarvoTurnstileLoading?: boolean;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

function loadTurnstileScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve();
    if (window.__tarvoTurnstileLoading) {
      const poll = window.setInterval(() => {
        if (window.turnstile) {
          window.clearInterval(poll);
          resolve();
        }
      }, 100);
      window.setTimeout(() => {
        window.clearInterval(poll);
        reject(new Error("turnstile timeout"));
      }, 8000);
      return;
    }
    window.__tarvoTurnstileLoading = true;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("turnstile load failed"));
    document.head.appendChild(script);
  });
}

/**
 * Renders nothing until NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
 * Reports the token via onToken ("" on error/expire).
 */
export function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!SITE_KEY || !ref.current) return;
    let cancelled = false;
    loadTurnstileScript()
      .then(() => {
        if (cancelled || !ref.current || !window.turnstile) return;
        ref.current.innerHTML = "";
        window.turnstile.render(ref.current, {
          sitekey: SITE_KEY,
          callback: (t) => onToken(t),
          "error-callback": () => onToken(""),
        });
      })
      .catch(() => {
        if (!cancelled) onToken("");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!SITE_KEY) return null;
  return <div ref={ref} className="cf-turnstile min-h-[65px]" aria-hidden={false} />;
}
