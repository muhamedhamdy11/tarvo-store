"use client";

import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";
import { WHATSAPP_URL } from "@/lib/data";

export function HelpPill() {
  const { t } = useLang();
  const pathname = usePathname();

  if (pathname.startsWith("/admin") || pathname.startsWith("/checkout")) return null;

  const clearMobileCta = pathname.startsWith("/product/");

  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noreferrer"
      aria-label={t("help.chat")}
      className={`group fixed ${clearMobileCta ? "bottom-28 md:bottom-24" : "bottom-5 md:bottom-7"} end-4 z-[205] grid h-12 w-12 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_18px_45px_-18px_rgba(8,8,10,0.55)] transition hover:scale-[1.06] md:end-7`}
    >
      <span className="grid place-items-center">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M9 8.7c.3-.6.6-.6 1-.6h.3c.2 0 .4 0 .6.4l.7 1.6c.1.3 0 .5-.2.7l-.5.6c-.1.2-.2.4 0 .7.4.7 1.4 1.8 2.5 2.2.3.1.5.1.7-.1l.6-.6c.2-.2.4-.3.7-.2l1.6.8c.3.2.4.3.4.6 0 .3-.2 1.3-1 1.8-.5.3-1.2.5-2.4.1-2.7-.9-4.7-3-5.5-5.6-.3-1 0-1.9.4-2.4Z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </a>
  );
}
