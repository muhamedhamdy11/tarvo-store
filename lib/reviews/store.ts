import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { revalidateTag, unstable_cache } from "next/cache";

/**
 * Product reviews. Same dual-backend pattern as the other stores
 * (Supabase `reviews` row id "main" holding { items: [...] }, or local
 * `.data/reviews.json`). Resilient by design: if Supabase is unreachable
 * (e.g. the table has not been created yet) we fall back to the file.
 * Reviews attached to a delivered order are verified + auto-approved;
 * others wait for admin moderation.
 *
 * Reads are cached under the "reviews" tag (one backend read per
 * invalidation instead of one per pageview); every mutation revalidates the
 * tag so public pages pick up changes on the next request.
 */

export type Review = {
  id: string;
  productId: string;
  name: string;
  rating: number;
  text: string;
  lang: "ar" | "en";
  verified: boolean;
  approved: boolean;
  createdAt: string;
};

type State = { items: Review[] };

const DATA_DIR = process.env.ORDERS_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "reviews.json");
const MAX_ITEMS = 2000;

const SUPABASE_URL = process.env.SUPABASE_URL?.trim() || "";
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
const useSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

function sanitize(input: unknown): State {
  if (!input || typeof input !== "object") return { items: [] };
  const raw = (input as Record<string, unknown>).items;
  if (!Array.isArray(raw)) return { items: [] };
  const items: Review[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const o = entry as Record<string, unknown>;
    const rating = Math.max(1, Math.min(5, Math.round(Number(o.rating) || 0)));
    items.push({
      id: typeof o.id === "string" && o.id ? o.id : `rev-${items.length}`,
      productId: typeof o.productId === "string" ? o.productId.slice(0, 40) : "",
      name: typeof o.name === "string" ? o.name.slice(0, 60) : "",
      rating,
      text: typeof o.text === "string" ? o.text.slice(0, 600) : "",
      lang: o.lang === "en" ? "en" : "ar",
      verified: o.verified === true,
      approved: o.approved === true,
      createdAt:
        typeof o.createdAt === "string" ? o.createdAt : new Date().toISOString(),
    });
  }
  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items: items.slice(0, MAX_ITEMS) };
}

async function readFileState(): Promise<State> {
  try {
    const raw = await readFile(FILE, "utf8");
    return sanitize(JSON.parse(raw) as unknown);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("[reviews] file read failed", error);
    }
    return { items: [] };
  }
}

async function writeFileState(state: State): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(state), "utf8");
  await rename(tmp, FILE);
}

async function readState(): Promise<State> {
  if (useSupabase) {
    try {
      const { data, error } = await db()
        .from("reviews")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      if (data?.data) return sanitize(data.data);
      return { items: [] };
    } catch (error) {
      console.error("[reviews] supabase read failed, using file", error);
    }
  }
  return readFileState();
}

async function writeState(state: State): Promise<void> {
  if (useSupabase) {
    try {
      const { error } = await db()
        .from("reviews")
        .upsert(
          { id: "main", data: state, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        );
      if (error) throw error;
      return;
    } catch (error) {
      console.error("[reviews] supabase write failed, using file", error);
    }
  }
  await writeFileState(state);
}

const readStateCached = unstable_cache(readState, ["reviews-state-v1"], {
  tags: ["reviews"],
  revalidate: 300,
});

export async function listApprovedReviews(productId: string): Promise<Review[]> {
  const state = await readStateCached();
  return state.items.filter((r) => r.productId === productId && r.approved);
}

export async function listAllReviews(): Promise<Review[]> {
  const state = await readStateCached();
  return state.items;
}

export async function addReview(
  input: Omit<Review, "id" | "createdAt">
): Promise<Review> {
  const state = await readState();
  const review: Review = {
    ...input,
    id: `rev-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    createdAt: new Date().toISOString(),
  };
  state.items.unshift(review);
  state.items = state.items.slice(0, MAX_ITEMS);
  await writeState(state);
  revalidateTag("reviews");
  return review;
}

export async function setReviewApproved(id: string, approved: boolean) {
  const state = await readState();
  state.items = state.items.map((r) =>
    r.id === id ? { ...r, approved } : r
  );
  await writeState(state);
  revalidateTag("reviews");
}

export async function deleteReview(id: string) {
  const state = await readState();
  state.items = state.items.filter((r) => r.id !== id);
  await writeState(state);
  revalidateTag("reviews");
}
