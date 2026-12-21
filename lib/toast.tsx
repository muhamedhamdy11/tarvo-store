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

type Toast = { id: number; text: string };

const ToastContext = createContext<{
  push: (text: string) => void;
} | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);

  const push = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  useEffect(() => {
    if (!items.length) return;
    const timer = window.setTimeout(() => setItems((prev) => prev.slice(1)), 3200);
    return () => window.clearTimeout(timer);
  }, [items]);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack pointer-events-none fixed inset-x-0 bottom-6 z-[260] flex flex-col items-center gap-2 px-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="toast-in flex items-center gap-3 rounded-full border border-bone/15 bg-ink/90 px-5 py-3 text-[11px] tracking-[0.18em] text-bone uppercase shadow-2xl backdrop-blur-xl"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-sand" />
            {item.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
