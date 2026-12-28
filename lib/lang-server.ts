import { cookies } from "next/headers";
import type { Lang } from "@/lib/i18n";

/**
 * The visitor's language, read on the server from the cookie the toggle writes.
 * Arabic is the default. Public routes render with it so the first paint, the
 * page title and the description are already in the right language.
 */
export async function serverLang(): Promise<Lang> {
  try {
    const jar = await cookies();
    return jar.get("tarvo_lang")?.value === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

/** Pick the string for the server-resolved language. */
export async function pickLang(en: string, ar: string): Promise<string> {
  return (await serverLang()) === "en" ? en : ar;
}
