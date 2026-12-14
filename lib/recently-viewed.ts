const KEY = "tarvo_recently_viewed_v1";
const MAX = 8;

export function loadRecentlyViewed(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string").slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(id: string) {
  if (typeof window === "undefined" || !id) return;
  try {
    const next = [id, ...loadRecentlyViewed().filter((x) => x !== id)].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode / storage full */
  }
}
