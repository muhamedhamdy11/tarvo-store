"use client";

import { useEffect, useRef } from "react";

/**
 * Lets the phone back gesture close an overlay instead of leaving the page.
 *
 * Opening pushes one history entry; a popstate while it is open closes the
 * overlay. Closing from a control drops that entry again, but only when the
 * URL has not moved, so a link tapped inside the overlay still navigates.
 */
export function useOverlayBack(open: boolean, close: () => void) {
  const pushedHref = useRef<string | null>(null);
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    const onPop = () => {
      if (pushedHref.current === null) return;
      pushedHref.current = null;
      closeRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (open) {
      if (pushedHref.current === null) {
        pushedHref.current = window.location.href;
        // Keep the router's own state on the entry; overwriting it would drop
        // what the framework needs to treat the next click as a soft navigation.
        window.history.pushState({ ...(window.history.state || {}), tarvoOverlay: true }, "");
      }
      return;
    }
    const pushed = pushedHref.current;
    if (pushed === null) return;
    pushedHref.current = null;
    if (window.location.href === pushed) window.history.back();
  }, [open]);
}
