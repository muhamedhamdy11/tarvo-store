"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { cx } from "@/lib/format";
import { colorPhotos, type Product } from "@/lib/data";
import { useLang } from "@/lib/i18n";

type ArtKey =
  | "overshirt"
  | "tee"
  | "trouser"
  | "coat"
  | "knit"
  | "tote"
  | "blazer";

const ART_BY_ID: Record<string, ArtKey> = {
  "hd-01": "knit",
  "hz-01": "knit",
  "cr-01": "knit",
  "sw-01": "trouser",
};

function isDark(hex: string) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.55;
}

function Overshirt() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round">
      <path d="M82 66 70 72 54 152 72 158 80 116 78 250 162 250 160 116 168 158 186 152 170 72 158 66 138 62Q120 80 102 62Z" strokeLinecap="round" />
      <path d="M102 62 120 92 138 62" />
      <path d="M108 62 120 86 132 62" className="thin" />
      <path d="M120 92V250" />
      <path d="M78 240h84" className="dash" />
      <path d="M70 72 82 150M170 72 158 150" className="thin" />
      <path d="M54 152l18 6M168 158l18-6" className="thin" />
      <path d="M88 130h18v30H88zM134 130h18v30h-18z" />
      <path d="M88 137h18M134 137h18" className="thin" />
      <circle cx="120" cy="110" r="2.1" />
      <circle cx="120" cy="140" r="2.1" />
      <circle cx="120" cy="170" r="2.1" />
      <circle cx="120" cy="200" r="2.1" />
      <circle cx="120" cy="230" r="2.1" />
      <path d="M78 250l7-8M162 250l-7-8" className="thin" />
    </g>
  );
}

function Tee() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round">
      <path d="M84 76 60 88 54 126 74 130 80 112 78 244 162 244 160 112 166 130 186 126 180 88 156 76 136 70Q120 86 104 70Z" strokeLinecap="round" />
      <path d="M104 70Q120 88 136 70" />
      <path d="M100 68Q120 92 140 68" className="thin" />
      <path d="M78 234h84" className="dash" />
      <path d="M56 118l19 4M184 118l-19 4" className="thin" />
    </g>
  );
}

function Trouser() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round">
      <path d="M84 58h72l-4 18-6 174h-20l-6-104-6 104H94l-6-174z" strokeLinecap="round" />
      <path d="M84 70h72M84 76h72" className="thin" />
      <path d="M108 80 106 140M132 80 134 140" />
      <path d="M94 80q6 12 4 24M146 80q-6 12-4 24" className="thin" />
      <path d="M104 150v92M138 150v92" className="dash" />
      <path d="M92 58v-6M120 58v-6M148 58v-6" className="thin" />
      <path d="M94 240h14M132 240h14" className="thin" />
    </g>
  );
}

function Coat() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round">
      <path d="M84 62 64 72 50 200 68 206 78 150 74 278H166l-4-128 10 56 18-6L176 72 156 62 137 58Q120 74 103 58Z" strokeLinecap="round" />
      <path d="M103 58 120 112 137 58" />
      <path d="M108 60 120 98 132 60" className="thin" />
      <path d="M120 112V278" />
      <path d="M76 162h88" className="thin" />
      <path d="M92 180l18-4M130 176l18 4" />
      <path d="M74 278l6-8M166 278l-6-8" className="thin" />
      <circle cx="120" cy="152" r="2.1" />
      <circle cx="120" cy="196" r="2.1" />
      <circle cx="120" cy="240" r="2.1" />
      <path d="M64 72 78 196M176 72 162 196" className="thin" />
    </g>
  );
}

function Knit() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round">
      <path d="M82 74 58 86 52 162 72 168 78 112 76 238h88l-2-126 6 56 20-6L182 86 158 74 138 68Q120 84 102 68Z" strokeLinecap="round" />
      <path d="M102 68Q120 86 138 68" />
      <path d="M100 66Q120 92 140 66" className="thin" />
      <path d="M76 228h88" />
      <path d="M84 228v10M94 228v10M104 228v10M114 228v10M124 228v10M134 228v10M144 228v10M154 228v10" className="thin" />
      <path d="M52 154l20 6M188 154l-20 6" className="thin" />
      <path d="M72 168l8-1M168 167l8 1" className="thin" />
    </g>
  );
}

function Tote() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round">
      <path d="M74 92h92l10 152H64Z" strokeLinecap="round" />
      <path d="M96 92C96 52 144 52 144 92" />
      <path d="M104 92C104 62 136 62 136 92" className="thin" />
      <path d="M74 104h92" className="dash" />
      <path d="M84 104 78 240M156 104l6 136" className="thin" />
      <path d="M70 232h100" className="thin" />
    </g>
  );
}

const FLATS: Record<ArtKey, () => React.JSX.Element> = {
  overshirt: Overshirt,
  tee: Tee,
  trouser: Trouser,
  coat: Coat,
  knit: Knit,
  tote: Tote,
  blazer: Coat,
};

export function ProductVisual({
  product,
  color,
  src,
  className,
  showMeta = true,
  artScale = 1,
  label,
  view = "photo",
  photoScale = 1,
  sizes = "(max-width: 768px) 50vw, (max-width: 1200px) 40vw, 30vw",
  priority = false,
  alt,
}: {
  product: Product;
  color?: string;
  src?: string;
  className?: string;
  index?: number;
  showMeta?: boolean;
  artScale?: number;
  label?: string;
  view?: "photo" | "flat";
  photoScale?: number;
  sizes?: string;
  priority?: boolean;
  alt?: string;
}) {
  const { lang } = useLang();
  const tone = color || product.colors[0].hex;
  // When the caller only knows the colour (hex or English name), show that
  // colour's own photo instead of the product's default image.
  const colorIdx = color
    ? product.colors.findIndex(
        (c) =>
          c.hex.toLowerCase() === color.toLowerCase() ||
          c.name.en.toLowerCase() === color.toLowerCase() ||
          c.name.ar === color
      )
    : -1;
  const autoSrc =
    colorIdx >= 0 ? colorPhotos(product, colorIdx)[0] : product.image;
  const dark = isDark(tone);
  const key = ART_BY_ID[product.id] || "tee";
  const Flat = FLATS[key];
  const photo = view === "photo" && Boolean(product.image);
  // On real product photos the garment already carries the brand mark, so
  // keep the image clean; the corner captions only belong on flat artwork.
  const showOverlayMeta = showMeta && !photo;

  return (
    <div
      className={cx("tone relative isolate overflow-hidden", className)}
      style={
        {
          "--tone": tone,
          "--art": dark ? "#efe9de" : "#141410",
        } as CSSProperties
      }
    >
      {photo ? (
        <>
          <Image
            src={src || autoSrc}
            alt={alt || (lang === "ar" ? product.imageAlt.ar : product.imageAlt.en) || product.imageAlt.en}
            fill
            priority={priority}
            sizes={sizes}
            className="object-cover"
            style={{ transform: `scale(${photoScale})` }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(20,16,10,0.16),transparent_28%,transparent_72%,rgba(20,16,10,0.2))]"
          />
          {showOverlayMeta && (
            <>
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-ink/45 to-transparent"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/45 to-transparent"
              />
            </>
          )}
        </>
      ) : (
        <>
          <div className="pointer-events-none absolute inset-0 techgrid opacity-25" />

          <svg
            viewBox="0 0 240 300"
            className="flat-svg absolute inset-0 h-full w-full"
            style={{ padding: "9%", transform: `scale(${artScale})` }}
            aria-hidden="true"
          >
            <g transform="translate(0 6)">
              <Flat />
            </g>
            <g stroke="currentColor" strokeWidth="0.7" opacity="0.28">
              <path d="M18 24h8M22 20v8" />
              <path d="M214 272h8M218 268v8" />
            </g>
          </svg>
        </>
      )}

      {showOverlayMeta && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[2] flex items-start justify-between p-4 md:p-5"
        >
          <span className={photo ? "art-meta !text-bone/70" : "art-meta"}>
            TARVO — D-001
          </span>
        </div>
      )}

      {showOverlayMeta && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex items-end justify-between gap-3 p-4 md:p-5"
        >
          <span className={photo ? "art-meta !text-bone/70" : "art-meta"}>
            {label || "Drop 001"}
          </span>
          <span
            className={cx(
              "art-meta hidden sm:block",
              photo && "!text-bone/70"
            )}
          >
            {((lang === "ar" ? product.subtitle?.ar : product.subtitle?.en) ?? "")
              .split("·")[0]
              .split(",")[0]
              .trim()
              .slice(0, 32) || "TARVO"}
          </span>
        </div>
      )}
    </div>
  );
}
