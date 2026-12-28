/**
 * Digit normalisation shared by every place the store parses typed numbers.
 *
 * Arabic-Indic (٠١٢٣٤٥٦٧٨٩ — U+0660–U+0669) and extended Arabic-Indic
 * (۰۱۲۳۴۵۶۷۸۹ — U+06F0–U+06F9, used on Persian/Urdu keyboards) both need to
 * read as 0–9 before any regex, phone check or size calculation sees them.
 */
const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const EXTENDED_ARABIC_INDIC = "۰۱۲۳۴۵۶۷۸۹";

export function toWesternDigits(input: string): string {
  if (!input) return input;
  return input.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => {
    const arabic = ARABIC_INDIC.indexOf(digit);
    if (arabic >= 0) return String(arabic);
    const extended = EXTENDED_ARABIC_INDIC.indexOf(digit);
    return extended >= 0 ? String(extended) : digit;
  });
}
