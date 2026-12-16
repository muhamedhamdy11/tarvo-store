"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { AdminSearch } from "./AdminSearch";

const ITEMS = [
  { href: "/admin", ar: "الرئيسية", en: "Home" },
  { href: "/admin/catalog", ar: "المنتجات", en: "Products" },
  { href: "/admin/stock", ar: "المخزون", en: "Stock" },
  { href: "/admin/orders", ar: "الأوردرات", en: "Orders" },
  { href: "/admin/settlements", ar: "تسويات الشحن", en: "COD settlement" },
  { href: "/admin/accounting", ar: "الحسابات", en: "Accounting" },
  { href: "/admin/reviews", ar: "التقييمات", en: "Reviews" },
  { href: "/admin/protection", ar: "الحماية والملخص", en: "Protection" },
  { href: "/admin/tavi", ar: "محادثات TAVI", en: "TAVI chats" },
  { href: "/admin/settings", ar: "الإعدادات", en: "Settings" },
] as const;

/**
 * Same navigation on every studio page so nobody has to remember URLs.
 * Horizontally scrollable on phones.
 */
export function AdminNav() {
  const pathname = usePathname() || "";
  const { lang } = useLang();

  return (
    <>
      <div className="mb-4">
        <AdminSearch />
      </div>
      <nav
        aria-label={lang === "ar" ? "أقسام لوحة التحكم" : "Dashboard sections"}
        className="-mx-1 mb-7 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
      {ITEMS.map((item) => {
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "shrink-0 rounded-full border px-4 py-2.5 text-[10px] tracking-[0.12em] uppercase transition",
              active
                ? "border-bone bg-bone text-ink"
                : "border-bone/20 text-bone/60 hover:border-bone/60 hover:text-bone"
            )}
          >
            {lang === "ar" ? item.ar : item.en}
          </Link>
        );
      })}
      </nav>
    </>
  );
}
