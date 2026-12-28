"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";
import { resolveSocialLinks } from "@/lib/data";
import { useCatalogMeta } from "@/lib/catalog/context";
import { Mark } from "@/components/Logo";

function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      {children}
    </svg>
  );
}

/**
 * Phone-only bottom bar: the social links and the TAVI launcher live in one
 * bar that is part of the page instead of two floating bubbles over the
 * content. It measures itself into --dock-bar-h and the height of any page
 * bar below it (the product buy bar, the checkout bar) into --page-bar-h, so
 * the page keeps its last row clear of both.
 *
 * Desktop keeps the floating docks; this renders below md only.
 */
export function MobileDock() {
  const { lang } = useLang();
  const { settings } = useCatalogMeta();
  const social = resolveSocialLinks(settings);
  const pathname = usePathname() || "";
  const ref = useRef<HTMLDivElement | null>(null);
  const ar = lang === "ar";
  // Pages that carry their own bottom bar keep it as the only chrome on
  // phones: the product page's buy bar (with its in-page TAVI and WhatsApp
  // chips) and the checkout bar. The bar still measures them, so the page
  // reserves their height.
  const ownBar =
    pathname.startsWith("/product/") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/admin");
  const hidden = pathname.startsWith("/admin") || pathname.startsWith("/checkout");

  useEffect(() => {
    const root = document.documentElement;
    if (hidden) {
      root.style.removeProperty("--dock-bar-h");
      root.style.removeProperty("--page-bar-h");
      return;
    }
    const el = ref.current;
    let frame = 0;
    const apply = () => {
      frame = 0;
      const viewport = window.innerHeight;
      let pageBar = 0;
      document.querySelectorAll<HTMLElement>(".bottom-dock, [data-buy-bar]").forEach((node) => {
        if (node === el) return;
        const style = window.getComputedStyle(node);
        if (style.display === "none" || style.visibility === "hidden") return;
        const rect = node.getBoundingClientRect();
        if (rect.height < 8 || rect.top >= viewport - 2) return;
        pageBar = Math.max(pageBar, rect.height);
      });
      const own = el ? Math.round(el.getBoundingClientRect().height) : 0;
      const dock = `${own}px`;
      const page = `${Math.round(pageBar)}px`;
      if (root.style.getPropertyValue("--dock-bar-h") !== dock) {
        root.style.setProperty("--dock-bar-h", dock);
      }
      if (root.style.getPropertyValue("--page-bar-h") !== page) {
        root.style.setProperty("--page-bar-h", page);
      }
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(apply);
    };
    apply();
    const observer = new ResizeObserver(schedule);
    if (el) observer.observe(el);
    // Hydration and late content (the product buy bar, a cart line) change
    // the page height after mount; watch the body so the measurement follows.
    observer.observe(document.body);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
      root.style.removeProperty("--dock-bar-h");
      root.style.removeProperty("--page-bar-h");
    };
  }, [hidden, ownBar]);

  if (hidden || ownBar) return null;

  const items = [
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
      className: "bg-[linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)] text-white",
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
    <div
      ref={ref}
      className="bottom-dock fixed inset-x-0 bottom-0 z-[80] border-t border-bone/12 bg-ink/95 backdrop-blur-xl md:hidden"
      style={{ bottom: "var(--page-bar-h, 0px)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-2">
          {items.map((item) => (
            <a
              key={item.key}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              aria-label={item.label}
              className={`grid h-9 w-9 place-items-center rounded-full ${item.className}`}
            >
              {item.glyph}
            </a>
          ))}
        </div>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("tarvo:open-tavi"))}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-sand px-4 py-2 text-[11.5px] font-semibold text-ink"
        >
          <Mark className="h-4 w-4" strokeWidth={2.6} />
          {ar ? "اسأل TAVI" : "Ask TAVI"}
        </button>
      </div>
    </div>
  );
}
