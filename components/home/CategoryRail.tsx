"use client";

import Link from "next/link";
import { useRef } from "react";
import { useLang } from "@/lib/i18n";
import { useCatalogMeta } from "@/lib/catalog/context";

type CatIcon =
  | "tee"
  | "overshirt"
  | "trouser"
  | "coat"
  | "knit"
  | "tote"
  | "all";

function Icon({ name }: { name: CatIcon }) {
  const paths: Record<CatIcon, React.ReactNode> = {
    tee: (
      <path
        d="M8.5 6.5 4 9l1.6 5 2.4-.9V21h12V13.1l2.4.9L24 9l-4.5-2.5-3 1.6c-.9 1-1.6 1.5-3 1.5s-2.1-.5-3-1.5l-3-1.6Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    ),
    overshirt: (
      <>
        <path
          d="M8.5 5.5 4 8l1.4 6 2.6-1V21h12V13l2.6 1L24 8l-4.5-2.5-3.2 2.4c-.7.9-1.5 1.4-2.8 1.4s-2.1-.5-2.8-1.4L8.5 5.5Z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M14 10.5V21M10.5 14h1.6M15.9 14h1.6" stroke="currentColor" strokeWidth="1.1" />
      </>
    ),
    trouser: (
      <>
        <path
          d="M8 4h12l-1 5-1 12h-3.6l-1-9-1 9H8.8L7.8 9 8 4Z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M8.3 8h11.4M12 8v3.5M16 8v3.5" stroke="currentColor" strokeWidth="1.1" />
      </>
    ),
    coat: (
      <>
        <path
          d="M8.5 5 4 7.5 3 15l2.5.8 1.6-5L6.5 22h15L20.9 10.8l1.6 5L25 15l-1-7.5L19.5 5 17 4c-.6 1.4-1.7 2.2-3 2.2S11.6 5.4 11 4L8.5 5Z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M14 8.5V22" stroke="currentColor" strokeWidth="1.1" />
      </>
    ),
    knit: (
      <>
        <path
          d="M8.5 6 4 8.5 3.2 16l2.4.7 1.6-4.8-.2 10.1h13.8L20.6 12l1.6 4.8 2.4-.7-.8-7.5L19.5 6l-2.9-.8c-.6 1.3-1.6 2-2.6 2s-2-.7-2.6-2L8.5 6Z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M8 19.5h12M10 19.5v2M13 19.5v2M16 19.5v2M19 19.5v2" stroke="currentColor" strokeWidth="1.1" />
      </>
    ),
    tote: (
      <>
        <path
          d="M6.5 8.5h15L23 22H5L6.5 8.5Z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M10 8.5V7a4 4 0 0 1 8 0v1.5"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </>
    ),
    all: (
      <>
        <rect x="4" y="4" width="6.2" height="6.2" rx="1" stroke="currentColor" strokeWidth="1.3" />
        <rect x="13.8" y="4" width="6.2" height="6.2" rx="1" stroke="currentColor" strokeWidth="1.3" />
        <rect x="4" y="13.8" width="6.2" height="6.2" rx="1" stroke="currentColor" strokeWidth="1.3" />
        <rect x="13.8" y="13.8" width="6.2" height="6.2" rx="1" stroke="currentColor" strokeWidth="1.3" />
      </>
    ),
  };

  return (
    <svg viewBox="0 0 28 26" fill="none" className="h-6 w-6 md:h-7 md:w-7" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export function CategoryRail() {
  const { t, bi } = useLang();
  const { categories } = useCatalogMeta();
  const trackRef = useRef<HTMLDivElement>(null);

  // Mirror the real shop categories (dashboard-managed) so no two rail items
  // open the same filtered page.
  const iconFor = (key: string): CatIcon =>
    key === "tops"
      ? "tee"
      : key === "outerwear"
        ? "overshirt"
        : key === "bottoms"
          ? "trouser"
          : key === "accessories"
            ? "tote"
            : "all";

  const items: Array<{ key: string; icon: CatIcon; label: string; href: string }> = [
    ...categories
      .filter((c) => !c.hidden && c.key !== "all")
      .map((c) => ({
        key: c.key,
        icon: iconFor(c.key),
        label: bi(c.label),
        href: `/shop?c=${c.key}`,
      })),
    { key: "all", icon: "all", label: t("cat.all"), href: "/shop" },
  ];

  const scroll = (dir: number) => {
    trackRef.current?.scrollBy({ left: dir * 260, behavior: "smooth" });
  };

  return (
    <section className="relative z-30 bg-paper">
      {/* No negative top margin: the promo bar and the "latest order" card can
          sit directly above this rail, and pulling it up cut into their text. */}
      <div className="wrap relative mt-3 md:mt-4">
        <div className="flex items-center gap-1 rounded-[18px] border border-white/5 bg-ink p-1.5 text-bone shadow-[0_26px_60px_-30px_rgba(8,8,10,0.7)] md:p-2">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Scroll categories"
            className="hidden h-10 w-10 shrink-0 place-items-center rounded-full text-bone/70 transition hover:bg-bone/10 hover:text-bone sm:grid"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 rtl:rotate-180" fill="none">
              <path
                d="M15 5 8 12l7 7"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div
            ref={trackRef}
            className="no-scrollbar flex flex-1 items-stretch overflow-x-auto scroll-smooth"
          >
            {items.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="group flex min-w-[86px] flex-1 flex-col items-center justify-center gap-2 border-e border-bone/10 px-3 py-3 text-center transition last:border-e-0 hover:bg-bone/[0.04] md:min-w-[92px] md:py-3.5"
              >
                <span className="text-bone/55 transition group-hover:text-sand">
                  <Icon name={item.icon} />
                </span>
                <span className="whitespace-nowrap text-[9px] tracking-[0.12em] text-bone/65 uppercase transition group-hover:text-bone">
                  {item.label}
                </span>
              </Link>
            ))}
          </div>

          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Scroll categories"
            className="hidden h-10 w-10 shrink-0 place-items-center rounded-full text-bone/70 transition hover:bg-bone/10 hover:text-bone sm:grid"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 rtl:rotate-180" fill="none">
              <path
                d="m9 5 7 7-7 7"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
