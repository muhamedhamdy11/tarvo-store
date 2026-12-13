"use client";

import { useId } from "react";
import { cx } from "@/lib/format";

export function RotatingSeal({
  className,
  text = "WEAR YOUR EVERYDAY · TARVO · DROP 001 ·",
}: {
  className?: string;
  text?: string;
}) {
  const id = useId().replace(/[:]/g, "");
  return (
    <div className={cx("pointer-events-none", className)}>
      <svg viewBox="0 0 120 120" className="spin-slow h-full w-full" aria-hidden="true">
        <defs>
          <path
            id={`seal-${id}`}
            d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0"
          />
        </defs>
        <circle cx="60" cy="60" r="58" fill="none" stroke="currentColor" strokeOpacity="0.18" />
        <text
          fill="currentColor"
          fontSize="6.6"
          letterSpacing="2.35"
          fontFamily="var(--font-inter), sans-serif"
          fontWeight="500"
        >
          <textPath href={`#seal-${id}`}>{text}</textPath>
        </text>
      </svg>
    </div>
  );
}
