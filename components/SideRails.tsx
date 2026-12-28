"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";
import { resolveSocialLinks } from "@/lib/data";
import { useCatalogMeta } from "@/lib/catalog/context";
import { Mark } from "@/components/Logo";
import { cx } from "@/lib/format";

function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-3 w-3 md:h-4 md:w-4 lg:h-[17px] lg:w-[17px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/** How long the visitor has to stop touching the page, at the top, before the rails come back. */
const IDLE_MS = 1400;

/**
 * Two rails on the screen edges: social links on the start side, the TAVI
 * launcher on the end side, both vertically centred. Every circle is whole at
 * every width and sized to fit inside the page gutter, so no circle is ever
 * cut by the screen edge or laid over a control.
 *
 * The rail column itself never takes a tap: only the circles and the TAVI
 * button are hit targets, so the strip along each edge stays transparent to
 * the page underneath.
 *
 * They belong to the first look at a page only. The first tap, wheel, key or
 * scroll retracts them, and they stay out of the way while the visitor is
 * moving through the page. The one way back is the top of the page plus a
 * still finger for a moment, so TAVI and the social links are reachable again
 * without ever sitting over content someone is reading.
 */
export function SideRails() {
  const { lang } = useLang();
  const { settings } = useCatalogMeta();
  const social = resolveSocialLinks(settings);
  const pathname = usePathname() || "";
  const ar = lang === "ar";
  const [shown, setShown] = useState(true);
  const lastTouch = useRef(0);
  const timer = useRef<number | null>(null);

  // His rule: the rails and the TAVI circle belong to the home page only.
  // Everywhere else they were sitting on top of buttons and body copy.
  const hiddenRoute = pathname !== "/";

  useEffect(() => {
    if (hiddenRoute) return;
    const clear = () => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
    };
    const arm = () => {
      clear();
      timer.current = window.setTimeout(() => {
        timer.current = null;
        if (window.scrollY <= 6 && Date.now() - lastTouch.current >= IDLE_MS - 100) {
          setShown(true);
        }
      }, IDLE_MS);
    };
    const retreat = () => {
      lastTouch.current = Date.now();
      setShown(false);
      clear();
      if (window.scrollY <= 6) arm();
    };
    window.addEventListener("scroll", retreat, { passive: true });
    window.addEventListener("pointerdown", retreat, { passive: true, capture: true });
    window.addEventListener("touchstart", retreat, { passive: true, capture: true });
    window.addEventListener("wheel", retreat, { passive: true });
    window.addEventListener("keydown", retreat);
    return () => {
      clear();
      window.removeEventListener("scroll", retreat);
      window.removeEventListener("pointerdown", retreat, true);
      window.removeEventListener("touchstart", retreat, true);
      window.removeEventListener("wheel", retreat);
      window.removeEventListener("keydown", retreat);
    };
  }, [hiddenRoute]);

  if (hiddenRoute) return null;

  const socials = [
    {
      key: "whatsapp",
      label: ar ? "واتساب" : "WhatsApp",
      href: social.whatsappUrl,
      className: "bg-[#25D366] text-white",
      glyph: (
        <Glyph>
          <path d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z" strokeLinejoin="round" />
        </Glyph>
      ),
    },
    {
      key: "instagram",
      label: ar ? "إنستجرام" : "Instagram",
      href: social.instagramUrl,
      className:
        "bg-[linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)] text-white",
      glyph: (
        <Glyph>
          <rect x="4" y="4" width="16" height="16" rx="4.5" />
          <circle cx="12" cy="12" r="3.6" />
        </Glyph>
      ),
    },
    {
      key: "facebook",
      label: ar ? "فيسبوك" : "Facebook",
      href: social.facebookUrl,
      className: "bg-[#1877F2] text-white",
      glyph: (
        <Glyph>
          <path d="M15.5 4H14a3.6 3.6 0 0 0-3.6 3.6V10H8v3h2.4v7h3.1v-7h2.3l.4-3h-2.7V7.9c0-.6.4-1 1-1h1.9V4Z" strokeLinejoin="round" />
        </Glyph>
      ),
    },
    {
      key: "tiktok",
      label: ar ? "تيك توك" : "TikTok",
      href: social.tiktokUrl,
      className: "bg-black text-white",
      glyph: (
        <Glyph>
          <path d="M14 3.6v10.8a3.4 3.4 0 1 1-3.4-3.4" strokeLinecap="round" />
          <path d="M14 3.6c.4 2.7 1.9 4.2 4.8 4.6" strokeLinecap="round" />
        </Glyph>
      ),
    },
  ].filter((item) => item.href);

  return (
    <>
      <div
        aria-hidden={!shown}
        inert={!shown}
        className={cx(
          "side-rail pointer-events-none fixed inset-y-0 start-0 z-[214] flex flex-col justify-center gap-2 transition-opacity duration-300 ease-out start-0.5 md:start-0.5 lg:start-1 xl:start-1.5",
          shown ? "opacity-100" : "opacity-0"
        )}
      >
        {socials.map((item) => (
          <a
            key={item.key}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            aria-label={item.label}
            className={cx(
              "pointer-events-auto grid h-5 w-5 place-items-center rounded-full shadow-[0_10px_24px_-14px_rgba(8,8,10,0.7)] md:h-7 md:w-7 lg:h-9 lg:w-9 xl:h-10 xl:w-10",
              item.className
            )}
          >
            {item.glyph}
          </a>
        ))}
      </div>

      <div
        aria-hidden={!shown}
        inert={!shown}
        className={cx(
          "side-rail pointer-events-none fixed inset-y-0 end-0 z-[215] flex flex-col justify-center transition-opacity duration-300 ease-out end-0.5 md:end-0.5 lg:end-1 xl:end-1.5",
          shown ? "opacity-100" : "opacity-0"
        )}
      >
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("tarvo:open-tavi"))}
          aria-label={ar ? "اسأل TAVI" : "Ask TAVI"}
          className="pointer-events-auto grid h-5 w-5 place-items-center rounded-full border border-sand/30 bg-ink text-sand shadow-[0_14px_30px_-14px_rgba(8,8,10,0.75)] md:h-7 md:w-7 lg:h-9 lg:w-9 xl:h-10 xl:w-10"
        >
          <Mark className="h-[11px] w-[11px] md:h-3.5 md:w-3.5 lg:h-4 lg:w-4" strokeWidth={2.6} />
        </button>
      </div>
    </>
  );
}
