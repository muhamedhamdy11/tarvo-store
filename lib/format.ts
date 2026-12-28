export function formatEGP(n: number, lang: "en" | "ar" = "en") {
  const rounded = Math.round(n);
  const formatted = rounded.toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
  return lang === "ar" ? `${formatted} ج.م` : `${formatted} EGP`;
}

/** Locale digits (Arabic-Indic in AR) so counts match prices on the same screen. */
export function localizedNumber(n: number, lang: "en" | "ar" = "en") {
  return n.toLocaleString("en-US");
}

/**
 * Correct plural for a count of pieces, in both languages. English has two
 * forms; Arabic has four (1, 2, 3–10, 11+) and a single static word reads
 * wrong for every count but one.
 */
export function piecesWord(n: number, lang: "en" | "ar" = "en", saved = false) {
  if (lang === "ar") {
    if (n === 1) return saved ? "قطعة محفوظة" : "قطعة";
    if (n === 2) return saved ? "قطعتين محفوظتين" : "قطعتين";
    if (n >= 3 && n <= 10) return saved ? "قطع محفوظة" : "قطع";
    return saved ? "قطعة محفوظة" : "قطعة";
  }
  if (n === 1) return saved ? "piece saved" : "piece";
  return saved ? "pieces saved" : "pieces";
}

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function itemCount(n: number, lang: "en" | "ar" = "en") {
  const num = n.toLocaleString("en-US");
  // Arabic counts one as "قطعة واحدة" and two as "قطعتين"; anything else uses
  // the plural the number takes.
  if (lang === "ar") {
    if (n === 1) return "قطعة واحدة";
    if (n === 2) return "قطعتين";
    return `${num} ${n >= 3 && n <= 10 ? "قطع" : "قطعة"}`;
  }
  return `${num} ${n === 1 ? "piece" : "pieces"}`;
}
