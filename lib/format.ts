export function formatEGP(n: number, lang: "en" | "ar" = "en") {
  const rounded = Math.round(n);
  const formatted = rounded.toLocaleString(lang === "ar" ? "ar-EG" : "en-US", {
    maximumFractionDigits: 0,
  });
  return lang === "ar" ? `${formatted} ج.م` : `${formatted} EGP`;
}

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function itemCount(n: number, lang: "en" | "ar" = "en") {
  const num = n.toLocaleString(lang === "ar" ? "ar-EG" : "en-US");
  if (lang === "ar") return `${num} ${n === 1 ? "قطعة" : "قطع"}`;
  return `${num} ${n === 1 ? "piece" : "pieces"}`;
}
