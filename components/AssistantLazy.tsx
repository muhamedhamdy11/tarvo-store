"use client";

import dynamic from "next/dynamic";

/**
 * TAVI is useful but heavy (brain + chat UI) — load its chunk lazily after
 * the page's own JS so first paint isn't paying for it. The widget still
 * mounts immediately on the client and consumes any pending preset from
 * sessionStorage (see AssistantWidget) once it arrives.
 */
const AssistantWidget = dynamic(
  () => import("./assistant/AssistantWidget").then((m) => m.AssistantWidget),
  { ssr: false, loading: () => null }
);

export function AssistantLazy() {
  return <AssistantWidget />;
}
