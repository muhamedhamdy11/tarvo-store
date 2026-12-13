"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    const goToHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash) return false;
      const target = document.getElementById(decodeURIComponent(hash));
      if (!target) return false;
      window.requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: "auto", block: "start" });
      });
      return true;
    };

    if (!goToHash()) {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }, [pathname]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash) return;
      const target = document.getElementById(decodeURIComponent(hash));
      target?.scrollIntoView({ behavior: "auto", block: "start" });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return null;
}
