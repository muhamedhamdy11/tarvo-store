const WEEKEND = new Set([5, 6]); // Friday & Saturday in Egypt

export function addWorkingDays(base: Date, days: number) {
  const date = new Date(base);
  let added = 0;
  while (added < days) {
    date.setDate(date.getDate() + 1);
    if (!WEEKEND.has(date.getDay())) added += 1;
  }
  return date;
}

export function isCairoGiza(governorate: string) {
  return governorate === "Cairo" || governorate === "Giza";
}

export function deliveryEstimate(
  delivery: "standard" | "express",
  governorate: string,
  lang: "ar" | "en",
  base = new Date()
) {
  // New orders are standard only: 1–3 working days in Cairo & Giza, 3–5
  // elsewhere. "express" is kept for orders placed before the option was
  // retired, so their tracking page still shows the window they were promised.
  const cairo = isCairoGiza(governorate);
  const from =
    delivery === "express" ? addWorkingDays(base, 1) : addWorkingDays(base, cairo ? 1 : 3);
  const to =
    delivery === "express" ? addWorkingDays(base, 2) : addWorkingDays(base, cairo ? 3 : 5);

  const formatter = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const label =
    from.getTime() === to.getTime()
      ? formatter.format(from)
      : formatter.formatRange(from, to);

  return { from, to, label };
}
