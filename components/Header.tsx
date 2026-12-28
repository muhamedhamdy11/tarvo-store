"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart";
import { useWishlist } from "@/lib/wishlist";
import { useLang } from "@/lib/i18n";
import { cx, formatEGP } from "@/lib/format";
import { resolveSocialLinks } from "@/lib/data";
import { useCatalogMeta } from "@/lib/catalog/context";
import { Logo, Mark, WordmarkBold } from "./Logo";
import { SearchOverlay } from "./SearchOverlay";

type IconName =
  | "search"
  | "bag"
  | "menu"
  | "close"
  | "arrow"
  | "user"
  | "truck"
  | "returns"
  | "shield"
  | "star"
  | "instagram"
  | "tiktok"
  | "whatsapp"
  | "facebook"
  | "heart";

function Icon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    search: (
      <>
        <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="m16 16 4.3 4.3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </>
    ),
    bag: (
      <>
        <path
          d="M5.5 8h13l-1 12h-11l-1-12Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M9 8V6.5a3 3 0 0 1 6 0V8"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </>
    ),
    heart: (
      <path
        d="M12 20.7C6.4 17 3 13.6 3 9.9 3 7.2 5.1 5 7.7 5c1.7 0 3.3.9 4.3 2.5C13 5.9 14.6 5 16.3 5 18.9 5 21 7.2 21 9.9c0 3.7-3.4 7.1-9 10.8Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M5 19.5c1.2-3.3 3.7-5 7-5s5.8 1.7 7 5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </>
    ),
    truck: (
      <>
        <path
          d="M3 7h10v9H3zM13 10h4l3 3v3h-7z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="7" cy="18" r="1.6" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="17" cy="18" r="1.6" stroke="currentColor" strokeWidth="1.5" />
      </>
    ),
    returns: (
      <>
        <path
          d="M4 9a8 8 0 1 1 1.2 6.4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M4 4v5h5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
    shield: (
      <>
        <path
          d="M12 3.5 19 6v5.4c0 4.2-2.8 7.4-7 9.1-4.2-1.7-7-4.9-7-9.1V6l7-2.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="m8.8 12 2.2 2.2 4.4-4.4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
    star: (
      <path
        d="m12 3.8 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L12 3.8Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    ),
    instagram: (
      <>
        <rect
          x="4"
          y="4"
          width="16"
          height="16"
          rx="4.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="12" cy="12" r="3.6" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="17.2" cy="6.9" r="1" fill="currentColor" />
      </>
    ),
    tiktok: (
      <>
        <path
          d="M14 3.6v10.8a3.4 3.4 0 1 1-3.4-3.4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M14 3.6c.4 2.7 1.9 4.2 4.8 4.6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </>
    ),
    whatsapp: (
      <>
        <path
          d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M9 8.7c.3-.6.6-.6 1-.6h.3c.2 0 .4 0 .6.4l.7 1.6c.1.3 0 .5-.2.7l-.5.6c-.1.2-.2.4 0 .7.4.7 1.4 1.8 2.5 2.2.3.1.5.1.7-.1l.6-.6c.2-.2.4-.3.7-.2l1.6.8c.3.2.4.3.4.6 0 .3-.2 1.3-1 1.8-.5.3-1.2.5-2.4.1-2.7-.9-4.7-3-5.5-5.6-.3-1 0-1.9.4-2.4Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </>
    ),
    facebook: (
      <path
        d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5H16V4.9c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4V11H7.5v3h2.3v7h3.7Z"
        fill="currentColor"
        stroke="none"
      />
    ),
    menu: (
      <>
        <path
          d="M3 8h18M3 16h18"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </>
    ),
    close: (
      <path
        d="M5 5l14 14M19 5 5 19"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    ),
    arrow: (
      <path
        d="M5 12h14m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function LangToggle({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label={lang === "ar" ? "اللغة" : "Language"}
      className={cx("flex items-center gap-0.5", className)}
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={cx(
          "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-[10px] tracking-[0.12em] transition",
          lang === "en"
            ? "bg-bone text-ink"
            : "text-bone/70 hover:text-bone"
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("ar")}
        aria-pressed={lang === "ar"}
        className={cx(
          "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-[11px] transition",
          lang === "ar"
            ? "bg-bone text-ink"
            : "text-bone/70 hover:text-bone"
        )}
      >
        ع
      </button>
    </div>
  );
}

export function Header() {
  const { t, lang, setLang } = useLang();
  const { settings } = useCatalogMeta();
  const paused = settings?.orderingPaused === true;
  const socialLinks = resolveSocialLinks(settings);
  const { totals, setOpen } = useCart();
  const count = totals.count;
  const { ids: wishlistIds } = useWishlist();
  const wishlistCount = wishlistIds.length;
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);

  // Publish the header's real height as --header-h so sticky bars below it
  // (shop filters, policy sidebar) sit exactly under the header instead of
  // guessing a number that changes with the utility bar and the breakpoint.
  const headerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const apply = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) document.documentElement.style.setProperty("--header-h", `${h}px`);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    window.addEventListener("resize", apply);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMenu(false);
  }, [pathname]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  useEffect(() => {
    if (menu) {
      document.body.style.overflow = "hidden";
    } else if (!document.querySelector("[data-drawer-open='true']")) {
      document.body.style.overflow = "";
    }
  }, [menu]);

  const nav = [
    { href: "/", label: t("nav.home"), active: pathname === "/" },
    { href: "/shop", label: t("nav.shop"), active: pathname.startsWith("/shop") },
    { href: "/about", label: t("nav.about"), active: false },
    { href: "/orders", label: t("footer.track"), active: pathname.startsWith("/orders") },
  ];

  return (
    <>
      <header ref={headerRef} className="fixed inset-x-0 top-0 z-[230]">
        {/* Utility bar */}
        <div className="border-b border-white/10 bg-ink text-bone/70">
          <div className="wrap flex h-8 items-center justify-between gap-6 text-[9.5px] tracking-[0.1em] md:h-9">
            <span className="flex min-w-0 items-center gap-2">
              <Icon name={paused ? "returns" : "truck"} className="h-4 w-4 shrink-0 text-sand" />
              <span className="truncate">
                {paused
                  ? lang === "ar"
                    ? "استقبال الأوردرات الجديدة متوقف مؤقتًا — بنرجع قريب"
                    : (
                      <>
                        <span className="min-[860px]:hidden">Orders paused — back soon</span>
                        <span className="hidden min-[860px]:inline">New orders are paused for now — back soon</span>
                      </>
                    )
                  : settings?.freeShippingThreshold
                    ? lang === "ar"
                      ? `شحن مجاني للطلبات فوق ${formatEGP(settings.freeShippingThreshold, lang)}`
                      : `Free shipping over ${formatEGP(settings.freeShippingThreshold, lang)}`
                    : t("home.barShip")}
              </span>
            </span>
            <span className="hidden items-center gap-2 md:flex">
              <Icon name="returns" className="h-3.5 w-3.5 text-sand" />
              {t("home.returns14")}
            </span>
            <div className="flex shrink-0 items-center gap-3 md:gap-4">
              <span className="hidden items-center gap-2 lg:flex">
                <Icon name="star" className="h-3.5 w-3.5 text-sand" />
                {t("home.trusted")}
              </span>
              <span className="hidden h-3 w-px bg-bone/15 lg:block" />
              <a
                href={socialLinks.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="hidden h-8 w-6 place-items-center transition hover:text-bone sm:grid"
              >
                <Icon name="instagram" className="h-3.5 w-3.5" />
              </a>
              {socialLinks.tiktokUrl && (
                <a
                  href={socialLinks.tiktokUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="TikTok"
                  className="hidden h-8 w-6 place-items-center transition hover:text-bone sm:grid"
                >
                  <Icon name="tiktok" className="h-3.5 w-3.5" />
                </a>
              )}
              <a
                href={socialLinks.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="hidden h-8 w-6 place-items-center transition hover:text-bone sm:grid"
              >
                <Icon name="whatsapp" className="h-3.5 w-3.5" />
              </a>
              {socialLinks.facebookUrl && (
                <a
                  href={socialLinks.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="hidden h-8 w-6 place-items-center transition hover:text-bone sm:grid"
                >
                  <Icon name="facebook" className="h-3.5 w-3.5" />
                </a>
              )}
              <span className="hidden h-3 w-px bg-bone/15 sm:block" />
              <LangToggle />
            </div>
          </div>
        </div>

        {/* Main bar */}
        <div
          className={cx(
            "border-b border-ink/10 bg-paper/95 text-ink backdrop-blur-xl transition-shadow duration-300",
            scrolled && "shadow-[0_14px_40px_-28px_rgba(8,8,10,0.5)]"
          )}
        >
          <div className="wrap flex h-[72px] items-center gap-4 md:h-[76px] md:gap-6">
            <button
              onClick={() => setMenu(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/10 transition hover:border-ink/30 lg:hidden"
              aria-label={t("nav.menu")}
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>

            <Link
              href="/"
              className="shrink-0 text-ink"
              aria-label="TARVO home"
            >
              <WordmarkBold className="text-[26px] md:text-[30px]" />
            </Link>

            <nav className="ms-2 hidden items-center gap-0.5 rounded-full bg-ink/[0.035] p-1 lg:flex">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cx(
                    "rounded-full px-4 py-2 text-[11px] font-medium transition-colors",
                    item.active
                      ? "bg-[#e6ddcd] text-ink"
                      : "text-ink/60 hover:text-ink"
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <button
              onClick={() => setSearch(true)}
              className="ms-auto hidden h-10 w-full max-w-[270px] items-center gap-2.5 rounded-full border border-ink/15 px-4 text-start text-[11px] text-ink/65 transition hover:border-ink/35 hover:text-ink/60 md:flex"
            >
              <Icon name="search" className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {lang === "ar" ? "ابحث عن قطعتك…" : "Search for your style…"}
              </span>
            </button>

            <div className="ms-auto flex shrink-0 items-center gap-1 md:ms-0 md:gap-2">
              <button
                onClick={() => window.dispatchEvent(new CustomEvent("tarvo:open-tavi"))}
                className="hidden h-10 items-center gap-1.5 rounded-full px-2.5 transition hover:bg-ink/[0.05] md:inline-flex"
                aria-label={lang === "ar" ? "اسأل TAVI" : "Ask TAVI"}
              >
                <Mark className="h-[19px] w-[19px] shrink-0" strokeWidth={2.6} />
                <span className="text-[9.5px] font-semibold tracking-[0.16em] uppercase">
                  {lang === "ar" ? (
                    "TAVI"
                  ) : (
                    <>
                      <span className="min-[1120px]:hidden">TAVI</span>
                      <span className="hidden min-[1120px]:inline">Ask TAVI</span>
                    </>
                  )}
                </span>
              </button>

              <button
                onClick={() => setSearch(true)}
                className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-ink/[0.05] md:hidden"
                aria-label={t("common.search")}
              >
                <Icon name="search" className="h-[19px] w-[19px]" />
              </button>

              <Link
                href="/wishlist"
                aria-label={`${t("wishlist.title")} (${wishlistCount})`}
                className="relative grid h-10 w-10 place-items-center rounded-full transition hover:bg-ink/[0.05]"
              >
                <Icon name="heart" className="h-[19px] w-[19px]" />
                {wishlistCount > 0 && (
                  <span className="absolute end-0.5 top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-ink px-1 text-[9px] font-semibold text-paper">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                href="/orders"
                aria-label={t("footer.track")}
                className="hidden h-10 w-10 place-items-center rounded-full transition hover:bg-ink/[0.05] sm:grid"
              >
                <Icon name="user" className="h-[19px] w-[19px]" />
              </Link>

              <button
                onClick={() => setOpen(true)}
                className="group relative grid h-10 w-10 place-items-center rounded-full transition hover:bg-ink/[0.05]"
                aria-label={`${t("common.bag")} (${count})`}
              >
                <Icon name="bag" className="h-[19px] w-[19px]" />
                {count > 0 && (
                  <span className="absolute end-0.5 top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-ink px-1 text-[9px] font-semibold text-paper">
                    {count}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        inert={!menu}
        aria-hidden={!menu}
        className={cx(
          "fixed inset-0 z-[235] transition-[opacity,visibility] duration-500 lg:hidden",
          menu ? "visible opacity-100" : "invisible opacity-0"
        )}
        data-open={menu}
        role="dialog"
        aria-modal="true"
        aria-label={t("nav.menu")}
      >
        <div className="absolute inset-0 bg-ink" />
        <div className="hero-glow opacity-60" />
        <div className="relative flex h-full flex-col">
          <div className="wrap flex h-[72px] items-center justify-between">
            <Logo />
            <button
              onClick={() => setMenu(false)}
              className="grid h-10 w-10 place-items-center rounded-full border border-bone/20 transition hover:border-bone"
              aria-label={t("menu.close")}
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          </div>

          <div className="wrap flex min-h-0 flex-1 flex-col overflow-y-auto py-8">
            <div className="my-auto flex flex-col">
              <nav className="flex flex-col">
                {[
                  { href: "/", label: t("nav.home") },
                  { href: "/shop", label: t("nav.shop") },
                  { href: "/about", label: t("nav.about") },
                  { href: "/orders", label: t("footer.track") },
                ].map((item, i) => (
                  <div key={item.href} className="overflow-hidden">
                    <Link
                      href={item.href}
                      onClick={() => setMenu(false)}
                      className="menu-link group flex items-baseline gap-4 border-b border-bone/10 py-3.5"
                      style={{ transitionDelay: `${120 + i * 55}ms` }}
                    >
                      <span className="w-6 text-[9px] tabular-nums text-sand/60">
                        0{i + 1}
                      </span>
                      <span className="display text-[clamp(2rem,9vw,3rem)] transition-colors group-hover:text-sand">
                        {item.label}
                      </span>
                      <Icon
                        name="arrow"
                        className="ms-auto h-4 w-4 text-bone/20 transition group-hover:text-sand rtl:rotate-180"
                      />
                    </Link>
                  </div>
                ))}
              </nav>

              <div className="mt-10 flex items-end justify-between gap-6">
                <div>
                  <p className="eyebrow mb-3">{t("footer.contact")}</p>
                  <a
                    href={socialLinks.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block py-1.5 text-sm text-bone/70"
                  >
                    {socialLinks.instagramLabel}
                  </a>
                  {socialLinks.tiktokUrl && (
                    <a
                      href={socialLinks.tiktokUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block py-1.5 text-sm text-bone/70"
                    >
                      TikTok · {socialLinks.tiktokLabel}
                    </a>
                  )}
                  {socialLinks.facebookUrl && (
                    <a
                      href={socialLinks.facebookUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block py-1.5 text-sm text-bone/70"
                    >
                      Facebook
                    </a>
                  )}
                  <a
                    href={socialLinks.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block py-1.5 text-sm text-bone/70"
                  >
                    WhatsApp · <span dir="ltr">{socialLinks.whatsappLabel}</span>
                  </a>
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => setLang("en")}
                    className={cx(
                      "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2.5 text-[10px] tracking-[0.14em]",
                      lang === "en" ? "bg-bone text-ink" : "text-bone/70"
                    )}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => setLang("ar")}
                    className={cx(
                      "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2.5 text-[11px]",
                      lang === "ar" ? "bg-bone text-ink" : "text-bone/70"
                    )}
                  >
                    ع
                  </button>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-0 text-[9px] tracking-[0.16em] text-bone/55 uppercase">
                <Link
                  href="/policies/shipping"
                  onClick={() => setMenu(false)}
                  className="inline-block py-1.5 transition hover:text-bone"
                >
                  {t("footer.shipping")}
                </Link>
                <Link
                  href="/policies/returns"
                  onClick={() => setMenu(false)}
                  className="inline-block py-1.5 transition hover:text-bone"
                >
                  {t("footer.returns")}
                </Link>
                <Link
                  href="/policies/privacy"
                  onClick={() => setMenu(false)}
                  className="inline-block py-1.5 transition hover:text-bone"
                >
                  {t("footer.privacy")}
                </Link>
                <Link
                  href="/policies/terms"
                  onClick={() => setMenu(false)}
                  className="inline-block py-1.5 transition hover:text-bone"
                >
                  {t("footer.terms")}
                </Link>
              </div>

              <p className="mt-8 whitespace-pre-line text-[11px] leading-relaxed tracking-[0.14em] text-bone/55 uppercase">
                {t("menu.tagline")}
              </p>
            </div>
          </div>
        </div>
      </div>

      <SearchOverlay open={search} onClose={() => setSearch(false)} />
    </>
  );
}
