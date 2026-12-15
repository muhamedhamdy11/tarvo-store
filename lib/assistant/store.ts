import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * TAVI conversation log for the studio dashboard. Same dual-backend pattern
 * as the other stores: Supabase `tavi_log` row (id "main",
 * data = { entries: [...] }) or local `.data/tavi-log.json`. Resilient by
 * design: if Supabase is unreachable (e.g. the table has not been created
 * yet) we fall back to the file. Appends never throw to the caller — a
 * logging failure must never break the chat.
 *
 * Privacy: the widget never sends the tracking identifier turn (the
 * mobile/email typed for order lookup is not logged).
 */

export type TaviEntry = {
  id: string;
  sessionId: string;
  ts: string;
  lang: "ar" | "en";
  path: string;
  user: string;
  assistant: string;
};

type State = { entries: TaviEntry[] };

const DATA_DIR = process.env.ORDERS_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "tavi-log.json");
const MAX_ENTRIES = 500;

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
  if (!input || typeof input !== "object") return { entries: [] };
  const raw = (input as Record<string, unknown>).entries;
  if (!Array.isArray(raw)) return { entries: [] };
  const entries: TaviEntry[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const o = entry as Record<string, unknown>;
    const user = typeof o.user === "string" ? o.user.slice(0, 600) : "";
    const assistant = typeof o.assistant === "string" ? o.assistant.slice(0, 600) : "";
    if (!user && !assistant) continue;
    entries.push({
      id: typeof o.id === "string" && o.id ? o.id.slice(0, 64) : `tvi-${entries.length}`,
      sessionId: typeof o.sessionId === "string" ? o.sessionId.slice(0, 64) : "",
      ts: typeof o.ts === "string" ? o.ts : new Date().toISOString(),
      lang: o.lang === "en" ? "en" : "ar",
      path: typeof o.path === "string" ? o.path.slice(0, 120) : "",
      user,
      assistant,
    });
  }
  entries.sort((a, b) => b.ts.localeCompare(a.ts));
  return { entries: entries.slice(0, MAX_ENTRIES) };
}

async function readFileState(): Promise<State> {
  try {
    const raw = await readFile(FILE, "utf8");
    return sanitize(JSON.parse(raw) as unknown);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("[tavi-log] file read failed", error);
    }
    return { entries: [] };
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
        .from("tavi_log")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      if (data?.data) return sanitize(data.data);
      return { entries: [] };
    } catch (error) {
      console.error("[tavi-log] supabase read failed, using file", error);
    }
  }
  return readFileState();
}

async function writeState(state: State): Promise<void> {
  if (useSupabase) {
    try {
      const { error } = await db()
        .from("tavi_log")
        .upsert(
          { id: "main", data: state, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        );
      if (error) throw error;
      return;
    } catch (error) {
      console.error("[tavi-log] supabase write failed, using file", error);
    }
  }
  await writeFileState(state);
}

export async function listTaviEntries(limit = 200): Promise<TaviEntry[]> {
  const state = await readState();
  return state.entries.slice(0, limit);
}

export async function appendTaviEntry(input: {
  sessionId: string;
  lang: string;
  path: string;
  user: string;
  assistant: string;
}): Promise<void> {
  try {
    const user = input.user.trim().slice(0, 600);
    const assistant = input.assistant.trim().slice(0, 600);
    if (!user && !assistant) return;
    const state = await readState();
    state.entries.unshift({
      id: `tvi-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
      sessionId: input.sessionId.slice(0, 64),
      ts: new Date().toISOString(),
      lang: input.lang === "en" ? "en" : "ar",
      path: input.path.slice(0, 120),
      user,
      assistant,
    });
    state.entries = state.entries.slice(0, MAX_ENTRIES);
    await writeState(state);
  } catch (error) {
    console.error("[tavi-log] append failed", error);
  }
}
