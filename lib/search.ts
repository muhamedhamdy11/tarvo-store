/**
 * Shared text search for the storefront search overlay and TAVI.
 *
 * Normalises Arabic (diacritics, alef/ya/ta-marbuta variants) and expands
 * everyday Egyptian words into the vocabulary stored on products, so
 * "هودي اسود" finds the hoodie in Black and "بجامة" finds the
 * sweatpants. Pure functions, safe on the client and the server.
 */

export function normalizeSearch(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SYNONYMS: Record<string, string[]> = {
  // brand (people type the Arabic spelling)
  تارفو: ["tarvo"],
  ترافو: ["tarvo"],
  // pieces
  هودي: ["hoodie"],
  hoodie: ["هودي"],
  سويتشيرت: ["sweatshirt", "sweat"],
  sweatshirt: ["سويتشيرت"],
  سويت: ["sweatshirt", "sweatpants"],
  سوسته: ["zip", "half-zip"],
  زيب: ["zip", "half-zip"],
  "half-zip": ["سوسته", "zip"],
  halfzip: ["سوسته", "zip"],
  zip: ["سوسته"],
  كرو: ["crewneck"],
  كرونك: ["crewneck"],
  crewneck: ["كرو"],
  بنطلون: ["pants", "sweatpants"],
  بانتس: ["pants", "sweatpants"],
  بانت: ["pants", "sweatpants"],
  "wide-leg": ["واسع"],
  wideleg: ["واسع"],
  بجامه: ["sweatpants", "set"],
  تراكسوت: ["set", "sweatpants", "sweatshirt"],
  طقم: ["set"],
  pants: ["بنطلون"],
  sweatpants: ["بنطلون"],
  // colours
  اسود: ["black"],
  black: ["اسود"],
  ابيض: ["white"],
  white: ["ابيض"],
  رمادي: ["grey", "gray"],
  grey: ["رمادي"],
  gray: ["رمادي"],
  كريمي: ["cream"],
  بيج: ["cream", "beige"],
  cream: ["كريمي"],
  // who it is for
  رجالي: ["men", "unisex"],
  men: ["رجالي"],
  نسائي: ["women", "unisex"],
  women: ["نسائي"],
  للجنسين: ["unisex"],
  يونيسكس: ["unisex"],
  unisex: ["للجنسين"],
  // fabric
  فليس: ["fleece"],
  fleece: ["فليس"],
  مدبر: ["fleece", "brushed"],
  شتوي: ["fleece"],
};

/** Per-token alternatives for a query (the token itself first). */
export function queryTokenGroups(raw: string): string[][] {
  return normalizeSearch(raw)
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => [...new Set([token, ...(SYNONYMS[token] ?? [])])]);
}

/** True when every query token (or an Egyptian synonym) appears in the text. */
export function matchesSearch(haystack: string, rawQuery: string): boolean {
  const query = rawQuery.trim();
  if (!query) return false;
  const hay = normalizeSearch(haystack);
  const groups = queryTokenGroups(query);
  return groups.length > 0 && groups.every((alts) => alts.some((alt) => hay.includes(alt)));
}
