"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminLang } from "@/lib/admin-copy";
import type { NotificationItem } from "@/lib/notifications/store";

export function NotificationsBell({ lang }: { lang: AdminLang }) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const timer = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; items?: NotificationItem[]; unread?: number };
      if (res.ok && data.ok) {
        setItems(data.items ?? []);
        setUnread(data.unread ?? 0);
      }
    } catch {
      /* silent — bell just stays empty */
    }
  }, []);

  useEffect(() => {
    void load();
    timer.current = window.setInterval(() => void load(), 30000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [load]);

  const markAll = async () => {
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as { ok?: boolean; items?: NotificationItem[]; unread?: number };
      if (res.ok && data.ok) {
        setItems(data.items ?? []);
        setUnread(data.unread ?? 0);
      }
    } catch {
      /* ignore */
    }
  };

  const openItem = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await fetch("/api/admin/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: item.id }),
        });
      } catch {
        /* ignore */
      }
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, read: true } : i)));
      setUnread((n) => Math.max(0, n - 1));
    }
    setOpen(false);
    if (item.link) router.push(item.link);
  };

  const fmt = (iso: string) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Cairo",
    }).format(new Date(iso));

  return (
    <div className="relative z-50">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) void load();
        }}
        aria-label={lang === "ar" ? "الإشعارات" : "Notifications"}
        aria-expanded={open}
        className="relative grid h-10 w-10 place-items-center rounded-full border border-bone/20 text-bone/70 transition hover:border-bone hover:text-bone"
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden>
          <path
            d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M10 20a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-1 -end-1 grid h-4 min-w-4 place-items-center rounded-full bg-sand px-1 text-[9px] font-semibold text-ink">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute end-0 top-full z-50 mt-2 max-h-[70vh] w-[340px] max-w-[92vw] overflow-y-auto overscroll-contain rounded-[3px] border border-bone/15 bg-[#0d0d10] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:mt-0 max-sm:w-auto max-sm:max-w-none">
            <div className="flex items-center justify-between border-b border-bone/10 px-4 py-3">
              <p className="text-[11px] font-medium tracking-[0.08em] text-bone/70 uppercase">
                {lang === "ar" ? "الإشعارات" : "Notifications"}
              </p>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={() => void markAll()}
                  className="text-[10px] text-sand underline underline-offset-4 transition hover:text-bone"
                >
                  {lang === "ar" ? "تعليم الكل كمقروء" : "Mark all read"}
                </button>
              )}
            </div>
            <div className="max-h-[380px] overflow-y-auto">
              {items.length === 0 ? (
                <p className="px-4 py-6 text-center text-[11.5px] text-bone/65">
                  {lang === "ar" ? "لا توجد إشعارات بعد." : "No notifications yet."}
                </p>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void openItem(item)}
                    className="flex w-full gap-3 border-b border-bone/8 px-4 py-3 text-start transition hover:bg-bone/[0.04]"
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read ? "bg-bone/20" : "bg-sand"}`}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] text-bone/85">
                        {lang === "ar" ? item.title.ar : item.title.en}
                      </span>
                      {item.body && (
                        <span className="mt-0.5 block truncate text-[11px] text-bone/65">{item.body}</span>
                      )}
                      <span className="num mt-1 block text-[10px] tabular-nums text-bone/55">
                        {fmt(item.createdAt)}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
