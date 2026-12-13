"use client";

import type { ReactNode } from "react";
import { LangProvider, type Lang } from "@/lib/i18n";
import { CartProvider } from "@/lib/cart";
import { ToastProvider } from "@/lib/toast";

export function Providers({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: ReactNode;
}) {
  return (
    <LangProvider initial={initialLang}>
      <ToastProvider>
        <CartProvider>{children}</CartProvider>
      </ToastProvider>
    </LangProvider>
  );
}
