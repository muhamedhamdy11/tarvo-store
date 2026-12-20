"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { ADMIN_COPY, type AdminLang } from "@/lib/admin-copy";
import { formatEGP } from "@/lib/format";

type OrderHit = {
  id: string;
  status: string;
  total: number;
  name: string;
  phone: string;
  createdAt: string;
};
type ProductHit = {
  id: string;
  nameAr: string;
  nameEn: string;
  slug: string;
  price: number;
  hidden: boolean;
};

const C = {
  ar: {
    placeholder: "ابحث برقم طلب أو موبايل أو اسم عميل أو منتج…",
    orders: "طلبات",
    products: "منتجات",
    empty: "لا توجد نتائج مطابقة",
    hidden: "مخفي",
  },
  en: {
    placeholder: "Search order #, phone, customer or product…",
    orders: "Orders",
    products: "Products",
    empty: "No matches found",
    hidden: "Hidden",
  },
} as const;

/** Global dashboard search (orders + products), mounted in AdminNav. */
export function AdminSearch() {
  const { lang } = useLang();
  const adminLang: AdminLang = lang === "en" ? "en" : "ar";
  const c = C[adminLang];
  const statusLabels = ADMIN_COPY[adminLang].statusLabels;

  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<OrderHit[]>([]);
  const [products, setProducts] = useState<ProductHit[]>([]);
  const boxRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    const qq = q.trim();
    if (qq.length < 2) {
      setOrders([]);
      setProducts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const mySeq = ++seq.current;
    const t = window.setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch(`/api/admin/search?q=${encodeURIComponent(qq)}`);
          const data = (await res.json().catch(() => null)) as {
            ok?: boolean;
            orders?: OrderHit[];
            products?: ProductHit[];
          } | null;
          if (seq.current !== mySeq) return;
          setOrders(res.ok && data?.ok ? data.orders ?? [] : []);
          setProducts(res.ok && data?.ok ? data.products ?? [] : []);
        } catch {
          if (seq.current === mySeq) {
            setOrders([]);
            setProducts([]);
          }
        } finally {
          if (seq.current === mySeq) setLoading(false);
        }
      })();
    }, 300);
    return () => window.clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const showDropdown = open && q.trim().length >= 2;
  const noResults = !loading && orders.length === 0 && products.length === 0;

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={c.placeholder}
        aria-label={c.placeholder}
        className="field w-full"
      />
      {showDropdown && (
        <div className="absolute start-0 top-full z-50 mt-2 max-h-[60vh] w-full min-w-[280px] overflow-y-auto rounded-[3px] border border-bone/15 bg-[#0d0d10] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
          {orders.length > 0 && (
            <div className="border-b border-bone/10 px-3 py-2">
              <p className="mb-1.5 text-[9px] tracking-[0.16em] text-bone/70 uppercase">{c.orders}</p>
              {orders.map((o) => (
                <Link
                  key={o.id}
                  href={`/admin/orders/${o.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between gap-3 rounded-[2px] px-2 py-2 text-[12px] transition hover:bg-bone/[0.06]"
                >
                  <span className="min-w-0">
                    <span className="num font-medium text-bone" dir="ltr">
                      {o.id}
                    </span>
                    <span className="ms-2 truncate text-bone/60">{o.name}</span>
                  </span>
                  <span className="shrink-0 text-[10.5px] text-bone/55">
                    {statusLabels[o.status as keyof typeof statusLabels] ?? o.status} · {formatEGP(o.total, adminLang)}
                  </span>
                </Link>
              ))}
            </div>
          )}
          {products.length > 0 && (
            <div className="px-3 py-2">
              <p className="mb-1.5 text-[9px] tracking-[0.16em] text-bone/70 uppercase">{c.products}</p>
              {products.map((p) => (
                <Link
                  key={p.id}
                  href="/admin/catalog"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between gap-3 rounded-[2px] px-2 py-2 text-[12px] transition hover:bg-bone/[0.06]"
                >
                  <span className="min-w-0 truncate text-bone/85">
                    {adminLang === "ar" ? p.nameAr : p.nameEn}
                    {p.hidden && (
                      <span className="ms-2 rounded-full border border-bone/20 px-1.5 py-0.5 text-[8.5px] uppercase text-bone/70">
                        {c.hidden}
                      </span>
                    )}
                  </span>
                  <span className="num shrink-0 text-[11px] tabular-nums text-bone/60">
                    {formatEGP(p.price, adminLang)}
                  </span>
                </Link>
              ))}
            </div>
          )}
          {noResults && <p className="px-4 py-3 text-[11.5px] text-bone/55">{c.empty}</p>}
        </div>
      )}
    </div>
  );
}
