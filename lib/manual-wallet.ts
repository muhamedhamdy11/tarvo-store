import type { StoreSettings } from "@/lib/data";

/**
 * Manual Etisalat Cash wallet (backup payment method).
 *
 * The owner can put the business wallet number in the dashboard; checkout then
 * offers a manual wallet transfer next to cash on delivery. Orders created this
 * way stay "pending" until the owner confirms the transfer in the dashboard.
 * No gateway keys or Paymob account are required for this flow.
 */

export const MANUAL_WALLET_PROVIDER = { ar: "اتصالات كاش", en: "Etisalat Cash" } as const;

/** Normalise an Egyptian mobile number (wallet number) to 01xxxxxxxxx, or "". */
export function normalizeWalletNumber(raw: unknown): string {
  if (typeof raw !== "string") return "";
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("0020")) d = d.slice(4);
  else if (d.startsWith("20") && d.length === 12) d = d.slice(2);
  if (d.length === 10 && d.startsWith("1")) d = `0${d}`;
  return /^01[0125]\d{8}$/.test(d) ? d : "";
}

export type ManualWalletInfo = {
  active: boolean;
  number: string;
  name: string;
  provider: { ar: string; en: string };
};

export function manualWallet(settings?: Partial<StoreSettings> | null): ManualWalletInfo {
  const number = normalizeWalletNumber(settings?.walletNumber);
  const active = Boolean(number) && settings?.walletEnabled !== false;
  const name = typeof settings?.walletName === "string" ? settings.walletName.trim().slice(0, 80) : "";
  return { active, number, name, provider: MANUAL_WALLET_PROVIDER };
}
