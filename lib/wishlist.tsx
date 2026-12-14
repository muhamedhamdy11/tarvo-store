"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useLang } from "./i18n";
import { useToast } from "./toast";

type WishlistCtx = {
  ids: string[];
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  clear: () => void;
  hydrated: boolean;
};

const WishlistContext = createContext<WishlistCtx | null>(null);
const KEY = "tarvo_wishlist_v1";

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const { push } = useToast();
  const { t } = useLang();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setIds(parsed.filter((v): v is string => typeof v === "string"));
        }
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(ids));
    } catch {
      /* ignore */
    }
  }, [ids, hydrated]);

  const has = useCallback((id: string) => ids.includes(id), [ids]);

  const toggle = useCallback(
    (id: string) => {
      setIds((prev) => {
        if (prev.includes(id)) {
          push(t("wishlist.removed"));
          return prev.filter((x) => x !== id);
        }
        push(t("wishlist.added"));
        return [id, ...prev];
      });
    },
    [push, t]
  );

  const clear = useCallback(() => setIds([]), []);

  const value = useMemo<WishlistCtx>(
    () => ({ ids, has, toggle, clear, hydrated }),
    [ids, has, toggle, clear, hydrated]
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside WishlistProvider");
  return ctx;
}
