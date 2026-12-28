import { toWesternDigits } from "@/lib/digits";

/**
 * Customer identifier helpers shared by the protection engine, the checkout
 * and the dashboard. Pure functions — no server-only imports.
 */

/** Normalise an Egyptian mobile to 01xxxxxxxxx (digits only). */
export function normalizePhone(raw: string): string {
  let d = toWesternDigits(raw || "").replace(/\D/g, "");
  if (d.startsWith("0020")) d = d.slice(4);
  if (d.startsWith("20") && d.length === 12) d = d.slice(2);
  if (d.length === 10 && d.startsWith("1")) d = `0${d}`;
  return d;
}

export function isValidEgyptPhone(raw: string): boolean {
  return /^01[0125]\d{8}$/.test(normalizePhone(raw));
}

/**
 * Blacklist entries may be phones or emails. Emails are lowercased; phones are
 * normalised to 01xxxxxxxxx. Returns "" when the entry is not recognisable.
 */
export function normalizeBlacklistEntry(raw: string): string {
  const value = (raw || "").trim();
  if (!value) return "";
  if (value.includes("@")) {
    const email = value.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email.slice(0, 160) : "";
  }
  const phone = normalizePhone(value);
  return /^01[0125]\d{8}$/.test(phone) ? phone : "";
}

export function normalizeEmail(raw: string): string {
  return (raw || "").trim().toLowerCase();
}
