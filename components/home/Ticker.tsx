"use client";

import { useLang } from "@/lib/i18n";

export function Ticker() {
  const { t } = useLang();
  const items = t("home.marquee")
    .split("—")
    .map((s) => s.trim())
    .filter(Boolean);

  const half = [...items, ...items, ...items];

  return (
    <div className="marquee relative overflow-hidden border-y border-bone/10 bg-[#0a0a0c] py-4 md:py-5">
      <div className="marquee-track" style={{ "--dur": "58s" } as React.CSSProperties}>
        {[0, 1].map((rep) => (
          <div key={rep} className="flex shrink-0 items-center" aria-hidden={rep === 1}>
            {half.map((item, i) => (
              <span key={`${rep}-${i}`} className="flex items-center gap-8 whitespace-nowrap px-8">
                <span className="display text-[clamp(1.05rem,1.9vw,1.6rem)] text-bone/55">
                  {item}
                </span>
                <span className="h-1 w-1 rotate-45 bg-sand/70" />
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 start-0 w-24 bg-gradient-to-r from-[#0a0a0c] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 end-0 w-24 bg-gradient-to-l from-[#0a0a0c] to-transparent" />
    </div>
  );
}
