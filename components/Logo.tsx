import { cx } from "@/lib/format";

export function Mark({
  className,
  strokeWidth = 2.3,
  hole = true,
}: {
  className?: string;
  strokeWidth?: number;
  hole?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cx("h-8 w-8", className)}
    >
      <path
        d="M11.5 17h41"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path
        d="M32 17v31.2c0 6.2 4.4 9 10.6 9"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      {hole && (
        <circle
          cx="32"
          cy="26.6"
          r="2.4"
          stroke="currentColor"
          strokeWidth={strokeWidth * 0.62}
        />
      )}
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      dir="ltr"
      className={cx("font-brand inline-block leading-none", className)}
      style={{ letterSpacing: "0.32em", marginRight: "-0.32em" }}
    >
      TARVO
      <sup
        className="align-super text-[0.34em] tracking-normal"
        style={{ marginLeft: "0.1em" }}
      >
        ™
      </sup>
    </span>
  );
}

export function WordmarkBold({ className }: { className?: string }) {
  return (
    <span
      dir="ltr"
      className={cx("inline-block font-sans font-extrabold leading-none", className)}
      style={{ letterSpacing: "-0.045em" }}
    >
      TARVO
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-3", className)}>
      <Mark className="h-7 w-7 text-sand" strokeWidth={2.5} />
      <Wordmark className="text-[19px]" />
    </span>
  );
}

export function MonogramSeal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={cx("h-28 w-28", className)} aria-hidden="true">
      <circle
        cx="60"
        cy="60"
        r="57"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.28"
      />
      <circle
        cx="60"
        cy="60"
        r="47"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.12"
      />
      <g transform="translate(28 27) scale(1.02)">
        <path
          d="M8 12h48"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M32 12v37c0 8 5 11 13 11"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="32" cy="23" r="2.8" stroke="currentColor" strokeWidth="1.6" />
      </g>
    </svg>
  );
}
