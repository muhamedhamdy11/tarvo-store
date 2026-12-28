"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";
import { resolveSocialLinks } from "@/lib/data";
import { useCatalogMeta } from "@/lib/catalog/context";
import { cx } from "@/lib/format";

function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9 8.7c.3-.6.6-.6 1-.6h.3c.2 0 .4 0 .6.4l.7 1.6c.1.3 0 .5-.2.7l-.5.6c-.1.2-.4.3-.7-.1l.6-.6c.2-.2.4-.3.7-.2l1.6.8c.3.2.4.3.4.6 0 .3-.2 1.3-1.2 1.8-.5.3-1.2.5-2.4.1-2.7-.9-4.7-3-5.5-5.6-.3-1 0-1.9.4-2.4Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function InstagramGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3.8" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="17.1" cy="6.9" r="1.15" fill="currentColor" />
    </svg>
  );
}

function FacebookGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M15.5 3.5H14a4 4 0 0 0-4 4v2.5H7.5v3.2H10v7.3h3.4v-7.3h2.5l.5-3.2h-3V7.6c0-.6.4-1 1-1h2.1V3.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Floating social stack (like reference stores): one toggle button that
 * expands into WhatsApp / Instagram / Facebook circles. Sits on the start
 * side so it never collides with the TAVI launcher on the end side.
 */
export function SocialStack() {
  const { lang } = useLang();
  const { settings } = useCatalogMeta();
  const socialLinks = resolveSocialLinks(settings);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (pathname.startsWith("/admin") || pathname.startsWith("/checkout")) return null;

  const clearMobileCta = pathname.startsWith("/product/");
  const ar = lang === "ar";

  const items = [
    {
      key: "whatsapp",
      label: ar ? "واتساب" : "WhatsApp",
      href: socialLinks.whatsappUrl,
      className: "bg-[#25D366] text-white",
      glyph: <WhatsAppGlyph />,
    },
    {
      key: "instagram",
      label: ar ? "إنستجرام" : "Instagram",
      href: socialLinks.instagramUrl,
      className:
        "bg-[linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)] text-white",
      glyph: <InstagramGlyph />,
    },
    {
      key: "facebook",
      label: ar ? "فيسبوك" : "Facebook",
      href: socialLinks.facebookUrl,
      className: "bg-[#1877F2] text-white",
      glyph: <FacebookGlyph />,
    },
    {
      key: "tiktok",
      label: ar ? "تيك توك" : "TikTok",
      href: socialLinks.tiktokUrl,
      className: "bg-black text-white",
      glyph: (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M14 3.6v10.8a3.4 3.4 0 1 1-3.4-3.4" strokeLinecap="round" />
          <path d="M14 3.6c.4 2.7 1.9 4.2 4.8 4.6" strokeLinecap="round" />
        </svg>
      ),
    },
  ].filter((i) => i.href);

  return (
    <div
      className={cx(
        "floating-dock pointer-events-none fixed start-4 z-[214] hidden flex-col items-center gap-2.5 md:start-7 md:flex",
        clearMobileCta ? "dock-raised bottom-28 md:bottom-24" : "bottom-5 md:bottom-7"
      )}
    >
      <div
        inert={!open}
        aria-hidden={!open}
        className="flex flex-col items-center gap-2.5"
      >
        {items.map((it, i) => (
          <a
            key={it.key}
            href={it.href}
            target="_blank"
            rel="noreferrer"
            aria-label={it.label}
            tabIndex={open ? 0 : -1}
            style={{ transitionDelay: open ? `${i * 45}ms` : "0ms" }}
            className={cx(
              "grid h-12 w-12 place-items-center rounded-full shadow-[0_14px_35px_-12px_rgba(8,8,10,0.6)] transition-all duration-300 hover:scale-110",
              it.className,
              open
                ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
                : "pointer-events-none translate-y-2 scale-90 opacity-0"
            )}
          >
            {it.glyph}
          </a>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={ar ? "روابط التواصل الاجتماعي" : "Social links"}
        className="pointer-events-auto relative grid h-12 w-12 place-items-center rounded-full bg-ink text-bone shadow-[0_18px_45px_-18px_rgba(8,8,10,0.7)] ring-1 ring-sand/40 transition hover:scale-105"
      >
        <span
          className={cx(
            "relative block h-4 w-4 transition-transform duration-300",
            open && "rotate-45"
          )}
          aria-hidden="true"
        >
          <span className="absolute start-0 top-1/2 h-[1.8px] w-full -translate-y-1/2 rounded-full bg-current" />
          <span className="absolute start-1/2 top-0 h-full w-[1.8px] -translate-x-1/2 rounded-full bg-current rtl:translate-x-1/2" />
        </span>
        {!open && <span className="dot-live absolute end-1 top-1" />}
      </button>
    </div>
  );
}
