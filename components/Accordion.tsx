"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import type { Bi } from "@/lib/data";

export function Accordion({
  items,
  defaultOpen = 0,
}: {
  items: Array<{ q: Bi; a: Bi }>;
  defaultOpen?: number;
}) {
  const { bi } = useLang();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={i} className="border-b border-ink/15">
            <button
              onClick={() => setOpen(isOpen ? -1 : i)}
              className="flex w-full items-center justify-between gap-6 py-5 text-start transition-opacity hover:opacity-60"
              aria-expanded={isOpen}
            >
              <span className="display text-[18px] leading-snug md:text-[21px]">
                {bi(item.q)}
              </span>
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border border-ink/20 text-[14px] transition-transform duration-500 ${
                  isOpen ? "rotate-45 bg-ink text-bone" : ""
                }`}
                aria-hidden
              >
                +
              </span>
            </button>
            <div className="acc-panel" data-open={isOpen}>
              <div>
                <p className="max-w-xl pb-6 pe-10 text-[13px] leading-relaxed text-ink/60">
                  {bi(item.a)}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
