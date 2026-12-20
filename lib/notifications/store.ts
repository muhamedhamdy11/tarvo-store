import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { sendOwnerWhatsApp } from "./whatsapp";
import { sendOwnerTelegram } from "./telegram";
import { sendOwnerNtfy } from "./ntfy";

/**
 * Admin notifications feed (new orders, exchanges, signups, complaints,
 * status changes, cash collections). Same dual-backend pattern as the
 * orders/catalog/accounting stores: Supabase `notifications` row
 * (id "main", data = { items: [...] }) or local `.data/notifications.json`.
 */

export type NotificationItem = {
  id: string;
  type: string;
  title: { en: string; ar: string };
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
};

type State = { items: NotificationItem[] };

const DATA_DIR = process.env.ORDERS_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "notifications.json");
const MAX_ITEMS = 200;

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
  const items: NotificationItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const o = entry as Record<string, unknown>;
    const title = (o.title && typeof o.title === "object" ? o.title : {}) as Record<string, unknown>;
    const titleEn = typeof title.en === "string" ? title.en : "";
    const titleAr = typeof title.ar === "string" ? title.ar : titleEn;
    const createdAt = typeof o.createdAt === "string" ? o.createdAt : new Date().toISOString();
    items.push({
      id: typeof o.id === "string" && o.id ? o.id : `ntf-${items.length}`,
      type: typeof o.type === "string" ? o.type.slice(0, 40) : "info",
      title: { en: titleEn, ar: titleAr },
      body: typeof o.body === "string" ? o.body.slice(0, 400) : undefined,
      link: typeof o.link === "string" ? o.link.slice(0, 300) : undefined,
      read: o.read === true,
      createdAt,
    });
  }
  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items: items.slice(0, MAX_ITEMS) };
}

async function readState(): Promise<State> {
  if (useSupabase) {
    try {
      const { data, error } = await db()
        .from("notifications")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      if (data?.data) return sanitize(data.data);
    } catch (error) {
      console.error("[notifications] supabase read failed", error);
    }
    return { items: [] };
  }
  try {
    const raw = await readFile(FILE, "utf8");
    return sanitize(JSON.parse(raw) as unknown);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("[notifications] file read failed", error);
    }
    return { items: [] };
  }
}

async function writeState(state: State): Promise<void> {
  if (useSupabase) {
    const { error } = await db()
      .from("notifications")
      .upsert(
        { id: "main", data: state, updated_at: new Date().toISOString() },
        { onConflict: "id" }
      );
    if (error) throw error;
    return;
  }
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(state), "utf8");
  await rename(tmp, FILE);
}

export async function listNotifications(limit = 50): Promise<NotificationItem[]> {
  const state = await readState();
  return state.items.slice(0, limit);
}

export async function appendNotification(input: {
  type: string;
  title: { en: string; ar: string };
  body?: string;
  link?: string;
}): Promise<void> {
  try {
    const state = await readState();
    state.items.unshift({
      id: `ntf-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
      type: input.type.slice(0, 40),
      title: input.title,
      body: input.body?.slice(0, 400),
      link: input.link?.slice(0, 300),
      read: false,
      createdAt: new Date().toISOString(),
    });
    state.items = state.items.slice(0, MAX_ITEMS);
    const alertText = [input.title.ar, input.body].filter(Boolean).join("\n");
    await sendOwnerWhatsApp(alertText);
    await sendOwnerTelegram(alertText);
    await sendOwnerNtfy(alertText);
    await writeState(state);
  } catch (error) {
    console.error("[notifications] append failed", error);
  }
}

/** Remove notifications pointing at any of the given links. Returns count removed. */
export async function removeNotificationsByLinks(links: string[]): Promise<number> {
  if (!links.length) return 0;
  const drop = new Set(links);
  const state = await readState();
  const next = state.items.filter((it) => !it.link || !drop.has(it.link));
  const removed = state.items.length - next.length;
  if (removed > 0) {
    state.items = next;
    await writeState(state);
  }
  return removed;
}

export async function markNotificationsRead(id?: string): Promise<void> {
  const state = await readState();
  state.items = state.items.map((it) =>
    !id || it.id === id ? { ...it, read: true } : it
  );
  await writeState(state);
}

/**
 * Permanently remove notifications, optionally restricted to one `type`
 * (e.g. legacy "csp" report notifications). Returns count removed.
 */
export async function clearNotifications(type?: string): Promise<number> {
  const state = await readState();
  const next = type
    ? state.items.filter((it) => it.type !== type)
    : [];
  const removed = state.items.length - next.length;
  if (removed > 0) {
    state.items = next;
    await writeState(state);
  }
  return removed;
}
