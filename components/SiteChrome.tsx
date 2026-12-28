"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { ConsentAnalytics } from "./ConsentAnalytics";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";
import { SideRails } from "./SideRails";
import { AssistantLazy } from "./AssistantLazy";

/**
 * Store chrome around the page: header, footer, cart drawer, the phone bottom
 * bar and the TAVI assistant.
 *
 * The studio (/admin) renders on its own — no shop header, no shop footer, no
 * second search box and no assistant bubble — so its pages only carry the
 * admin navigation.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
  const isStudio = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isStudio) {
    return <main id="main">{children}</main>;
  }

  return (
    <>
      <Header />
      <ConsentAnalytics />
      <main id="main">{children}</main>
      <Footer />
      <CartDrawer />
      <SideRails />
      <AssistantLazy />
    </>
  );
}
