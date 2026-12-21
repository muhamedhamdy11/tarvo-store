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
import { BRAND, promoAmount, type Product, type PromoDef } from "./data";
import { minZoneRate } from "./shipping";
import { CatalogContext, useCatalogMeta } from "@/lib/catalog/context";
import { track } from "./analytics";

export type CartLine = {
  key: string;
  id: string;
  size: string;
  color: string;
  qty: number;
};

type Totals = {
  count: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promoValid: boolean;
  promoError: "invalid" | "min" | null;
  promoMinItems: number | null;
};

type CartCtx = {
  lines: CartLine[];
  items: Array<{ line: CartLine; product: Product }>;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (id: string, size: string, color: string, qty?: number) => void;
  addMany: (items: Array<{ id: string; size: string; color: string }>) => void;
  remove: (key: string) => void;
  setQty: (key: string, qty: number) => void;
  clear: () => void;
  promo: string;
  promoInput: string;
  setPromoInput: (v: string) => void;
  applyPromo: (code: string) => "ok" | "invalid" | "min";
  promoMinFor: (code: string) => number | null;
  removePromo: () => void;
  note: string;
  setNote: (v: string) => void;
  totals: Totals;
  hydrated: boolean;
};

const CartContext = createContext<CartCtx | null>(null);

const CART_KEY = "tarvo_cart_v1";
const PROMO_KEY = "tarvo_promo_v1";
const NOTE_KEY = "tarvo_note_v1";

function promoExpired(p: PromoDef) {
  return Boolean(p.expiresAt && Date.parse(p.expiresAt) < Date.now());
}

export function CartProvider({ children }: { children: ReactNode }) {
  const catalog = useContext(CatalogContext);
  const { promos = [], settings, promosReady } = useCatalogMeta();
  const freeShipThreshold = settings?.freeShippingThreshold ?? 0;
  const promoMap = useMemo(() => {
    const map: Record<string, PromoDef> = {};
    for (const p of promos) {
      if (p.active && !promoExpired(p)) map[p.code] = p;
    }
    return map;
  }, [promos]);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [promo, setPromo] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [note, setNote] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart) as CartLine[];
        if (Array.isArray(parsed)) {
          setLines(parsed.filter((l) => catalog.some((p) => p.id === l.id)));
        }
      }
      const rawPromo = localStorage.getItem(PROMO_KEY);
      if (rawPromo) {
        setPromo(rawPromo);
        setPromoInput(rawPromo);
      }
      const rawNote = localStorage.getItem(NOTE_KEY);
      if (rawNote) setNote(rawNote);
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(CART_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (promo) localStorage.setItem(PROMO_KEY, promo);
    else localStorage.removeItem(PROMO_KEY);
  }, [promo, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(NOTE_KEY, note);
  }, [note, hydrated]);

  useEffect(() => {
    if (!hydrated || !promosReady) return;
    // Drop a saved code that is no longer active (paused/expired/removed) so
    // it can't silently block checkout.
    if (promo && !promoMap[promo]) {
      setPromo("");
      setPromoInput("");
    }
  }, [hydrated, promosReady, promo, promoMap]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const add = useCallback((id: string, size: string, color: string, qty = 1) => {
    const product = catalog.find((p) => p.id === id);
    if (!product) return;
    const key = `${id}::${size}::${color}`;
    setLines((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) =>
          l.key === key ? { ...l, qty: Math.min(l.qty + qty, 9) } : l
        );
      }
      return [...prev, { key, id, size, color, qty: Math.min(qty, 9) }];
    });
    track("add_to_cart", {
      items: [
        {
          id: product.id,
          name: product.name.en,
          price: product.price,
          qty: Math.min(qty, 9),
        },
      ],
    });
    setOpen(true);
  }, []);

  const remove = useCallback((key: string) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }, []);

  const addMany = useCallback(
    (incoming: Array<{ id: string; size: string; color: string }>) => {
      setLines((prev) => {
        let next = [...prev];
        for (const item of incoming) {
          const key = `${item.id}::${item.size}::${item.color}`;
          const existing = next.find((l) => l.key === key);
          if (existing) {
            next = next.map((l) =>
              l.key === key ? { ...l, qty: Math.min(l.qty + 1, 9) } : l
            );
          } else {
            next.push({ key, id: item.id, size: item.size, color: item.color, qty: 1 });
          }
        }
        return next;
      });
      const tracked = incoming
        .map((item) => catalog.find((p) => p.id === item.id))
        .filter((product): product is Product => Boolean(product))
        .map((product) => ({
          id: product.id,
          name: product.name.en,
          price: product.price,
          qty: 1,
        }));
      if (tracked.length) track("add_to_cart", { items: tracked });
      const setRule = promoMap["SET15"];
      if (
        setRule &&
        incoming.length >= (setRule.minItems ?? 1)
      ) {
        setPromo("SET15");
        setPromoInput("SET15");
      }
      setOpen(true);
    },
    [promoMap]
  );

  const setQty = useCallback((key: string, qty: number) => {
    setLines((prev) =>
      prev.map((l) =>
        l.key === key ? { ...l, qty: Math.max(1, Math.min(qty, 9)) } : l
      )
    );
  }, []);

  const clear = useCallback(() => {
    setLines([]);
    setPromo("");
    setPromoInput("");
    setNote("");
  }, []);

  const items = useMemo(
    () =>
      lines
        .map((line) => ({ line, product: catalog.find((p) => p.id === line.id)! }))
        .filter((i) => Boolean(i.product)),
    [lines, catalog]
  );

  const count = useMemo(() => lines.reduce((n, l) => n + l.qty, 0), [lines]);

  const subtotal = useMemo(
    () =>
      items.reduce((sum, { line, product }) => sum + product.price * line.qty, 0),
    [items]
  );

  const promoError = useMemo<"invalid" | "min" | null>(() => {
    if (!promo) return null;
    const rule = promoMap[promo];
    if (!rule) return "invalid";
    if (rule.minItems && count < rule.minItems) return "min";
    return null;
  }, [promo, count, promoMap]);

  const promoMinItems = useMemo<number | null>(() => {
    if (!promo) return null;
    const min = promoMap[promo]?.minItems;
    return typeof min === "number" && min > 0 ? min : null;
  }, [promo, promoMap]);

  const discount = useMemo(() => {
    if (!promo) return 0;
    const rule = promoMap[promo];
    if (!rule || promoError) return 0;
    return promoAmount(rule, subtotal);
  }, [promo, promoError, subtotal, promoMap]);

  const shipping = useMemo(() => {
    if (subtotal === 0) return 0;
    if (freeShipThreshold > 0 && subtotal >= freeShipThreshold) return 0;
    // Lowest zone rate: the exact fee is resolved from the governorate at checkout.
    return minZoneRate(settings);
  }, [subtotal, settings, freeShipThreshold]);

  const total = Math.max(0, subtotal - discount + shipping);

  const applyPromo = useCallback(
    (code: string): "ok" | "invalid" | "min" => {
      const clean = code.trim().toUpperCase();
      if (!promoMap[clean]) return "invalid";
      if (promoMap[clean].minItems && count < promoMap[clean].minItems!) return "min";
      setPromo(clean);
      setPromoInput(clean);
      return "ok";
    },
    [count, promoMap]
  );

  const promoMinFor = useCallback(
    (code: string) => {
      const min = promoMap[code.trim().toUpperCase()]?.minItems;
      return typeof min === "number" && min > 0 ? min : null;
    },
    [promoMap]
  );

  const removePromo = useCallback(() => {
    setPromo("");
    setPromoInput("");
  }, []);

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      items,
      open,
      setOpen,
      add,
      addMany,
      remove,
      setQty,
      clear,
      promo,
      promoInput,
      setPromoInput,
      applyPromo,
      promoMinFor,
      removePromo,
      note,
      setNote,
      hydrated,
      totals: {
        count,
        subtotal,
        discount,
        shipping,
        total,
        promoValid: Boolean(promo) && !promoError,
        promoError,
        promoMinItems,
      },
    }),
    [
      lines,
      items,
      open,
      add,
      addMany,
      remove,
      setQty,
      clear,
      promo,
      promoInput,
      applyPromo,
      promoMinFor,
      removePromo,
      note,
      hydrated,
      count,
      subtotal,
      discount,
      shipping,
      total,
      promoError,
      promoMinItems,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}


