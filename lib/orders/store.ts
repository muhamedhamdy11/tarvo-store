import { randomBytes } from "node:crypto";
import os from "node:os";
import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Order, OrderStatus, PublicOrder } from "./types";

/**
 * Order store with two backends behind one small interface:
 *
 * - Supabase (production): when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are
 *   set, orders live in the `orders` table and audit events in `orders_audit`
 *   (see supabase/schema.sql). Each row stores the full order as JSON in the
 *   `data` column, so the schema stays in sync with `types.ts` effortlessly.
 * - Local file (development fallback): `.data/orders.json`, good for local dev
 *   and a single long-running server. Serverless hosts such as Vercel give
 *   each invocation an ephemeral filesystem, so production must use Supabase
 *   (or point ORDERS_DIR at a mounted volume).
 *
 * The service-role key is server-only: it bypasses Row Level Security, which
 * is why the tables enable RLS with no public policies. Never expose it to
 * the browser.
 */

/**
 * Where the JSON fallback lives. On Vercel the working directory is read-only,
 * so a preview deployment (no Supabase credentials) must write to the temp
 * directory instead, or every order save fails with EROFS and a 503.
 */
const DATA_DIR =
  process.env.ORDERS_DIR ||
  (process.env.VERCEL ? path.join(os.tmpdir(), "tarvo-data") : path.join(process.cwd(), ".data"));
const FILE = path.join(DATA_DIR, "orders.json");
const MAX_ORDERS = 5000;

type StoreFile = { version: 1; orders: Order[] };
type OrderPatch = Partial<
  Pick<
    Order,
    | "status"
    | "paymentStatus"
    | "emails"
    | "collectedAt"
    | "collectedAmount"
    | "shipment"
    | "customer"
    | "note"
    | "risk"
    | "returnInfo"
    | "reviewRequestedAt"
    | "paymentProof"
  >
>;

// ── Backend selection ──────────────────────────────────────────────────────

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

// ── File backend (local development) ───────────────────────────────────────

let queue: Promise<unknown> = Promise.resolve();

function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<Order[]> {
  try {
    const raw = await readFile(FILE, "utf8");
    const parsed = JSON.parse(raw) as StoreFile;
    return Array.isArray(parsed.orders) ? parsed.orders : [];
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return [];
    console.error("[orders] could not read store", error);
    return [];
  }
}

async function writeAll(orders: Order[]) {
  await mkdir(DATA_DIR, { recursive: true });
  const body: StoreFile = { version: 1, orders: orders.slice(0, MAX_ORDERS) };
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(body), "utf8");
  await rename(tmp, FILE);
}

async function fileCreateOrder(order: Order): Promise<Order> {
  return serial(async () => {
    const orders = await readAll();
    orders.unshift(order);
    await writeAll(orders);
    return order;
  });
}

async function fileDeleteOrder(id: string): Promise<boolean> {
  return serial(async () => {
    const orders = await readAll();
    const next = orders.filter(
      (order) => order.id.toUpperCase() !== id.trim().toUpperCase()
    );
    if (next.length === orders.length) return false;
    await writeAll(next);
    return true;
  });
}

async function fileUpdateOrder(
  id: string,
  patch: OrderPatch
): Promise<Order | null> {
  return serial(async () => {
    const orders = await readAll();
    const index = orders.findIndex(
      (order) => order.id.toUpperCase() === id.trim().toUpperCase()
    );
    if (index === -1) return null;
    const next = mergePatch(orders[index], patch);
    orders[index] = next;
    await writeAll(orders);
    return next;
  });
}

// ── Supabase backend (production) ──────────────────────────────────────────

async function sbCreateOrder(order: Order): Promise<Order> {
  const { error } = await db()
    .from("orders")
    .insert({ id: order.id, data: order, created_at: order.createdAt });
  if (error) throw error;
  return order;
}

async function sbGetOrder(id: string): Promise<Order | null> {
  const needle = id.trim().toUpperCase().replace(/[%_]/g, "");
  const { data, error } = await db()
    .from("orders")
    .select("data")
    .ilike("id", needle)
    .maybeSingle();
  if (error) {
    console.error("[orders] supabase read failed", error);
    return null;
  }
  return ((data?.data as Order | undefined) ?? null);
}

async function sbListOrders(limit = 200): Promise<Order[]> {
  const { data, error } = await db()
    .from("orders")
    .select("data")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[orders] supabase list failed", error);
    return [];
  }
  return ((data ?? []) as Array<{ data: Order }>).map((row) => row.data);
}

async function sbUpdateOrder(
  id: string,
  patch: OrderPatch
): Promise<Order | null> {
  const current = await sbGetOrder(id);
  if (!current) return null;
  const next = mergePatch(current, patch);
  const { error } = await db()
    .from("orders")
    .update({ data: next })
    .eq("id", current.id);
  if (error) throw error;
  return next;
}

async function sbDeleteOrder(id: string): Promise<boolean> {
  const current = await sbGetOrder(id);
  if (!current) return false;
  const { error } = await db().from("orders").delete().eq("id", current.id);
  if (error) throw error;
  return true;
}

function mergePatch(order: Order, patch: OrderPatch): Order {
  const now = new Date().toISOString();
  const baseHistory =
    order.statusHistory && order.statusHistory.length > 0
      ? order.statusHistory
      : [{ status: order.status, at: order.createdAt }];
  const statusHistory =
    patch.status && patch.status !== order.status
      ? [...baseHistory, { status: patch.status, at: now }]
      : baseHistory;
  return {
    ...order,
    ...patch,
    emails: { ...order.emails, ...patch.emails },
    statusHistory,
    updatedAt: now,
  };
}

// ── Public interface (unchanged for all routes) ────────────────────────────

export function makeOrderId() {
  // Cryptographically random (40-bit): order numbers must not be
  // guessable from the time or predictable sequences.
  return `TRV-${randomBytes(5).toString("hex").toUpperCase()}`;
}

export async function createOrder(order: Order): Promise<Order> {
  return useSupabase ? sbCreateOrder(order) : fileCreateOrder(order);
}

export async function getOrder(id: string): Promise<Order | null> {
  if (useSupabase) return sbGetOrder(id);
  const orders = await readAll();
  const needle = id.trim().toUpperCase();
  return orders.find((order) => order.id.toUpperCase() === needle) || null;
}

/** Find an order created with a given checkout idempotency key, if any. */
export async function findOrderByIdempotencyKey(
  key: string
): Promise<Order | null> {
  const needle = key.trim();
  if (!needle) return null;
  if (useSupabase) {
    try {
      const { data, error } = await db()
        .from("orders")
        .select("data")
        .eq("data->>idempotencyKey", needle)
        .limit(1)
        .maybeSingle();
      if (error) {
        console.error("[orders] idempotency lookup failed", error);
        return null;
      }
      return (data?.data as Order | undefined) ?? null;
    } catch (error) {
      console.error("[orders] idempotency lookup failed", error);
      return null;
    }
  }
  const orders = await readAll();
  return orders.find((order) => order.idempotencyKey === needle) ?? null;
}

export async function listOrders(limit = 200): Promise<Order[]> {
  if (useSupabase) return sbListOrders(limit);
  const orders = await readAll();
  return orders.slice(0, limit);
}

export async function updateOrder(
  id: string,
  patch: OrderPatch
): Promise<Order | null> {
  return useSupabase ? sbUpdateOrder(id, patch) : fileUpdateOrder(id, patch);
}

export async function deleteOrder(id: string): Promise<boolean> {
  return useSupabase ? sbDeleteOrder(id) : fileDeleteOrder(id);
}

export async function appendAudit(line: Record<string, unknown>) {
  const payload = { at: new Date().toISOString(), ...line };
  try {
    if (useSupabase) {
      const { error } = await db()
        .from("orders_audit")
        .insert({ at: payload.at, line: payload });
      if (error) throw error;
      return;
    }
    await mkdir(DATA_DIR, { recursive: true });
    await appendFile(
      path.join(DATA_DIR, "orders-audit.jsonl"),
      JSON.stringify(payload) + "\n",
      "utf8"
    );
  } catch (error) {
    console.error("[orders] audit write failed", error);
  }
}

export function toPublicOrder(order: Order): PublicOrder {
  const {
    emails: _emails,
    mode: _mode,
    idempotencyKey: _idem,
    paymentProof: _proof,
    ...rest
  } = order;
  return rest;
}

export const ORDER_STATUSES: OrderStatus[] = [
  "new",
  "packed",
  "shipped",
  "in_transit",
  "delivered",
  "returned",
  "cancelled",
];

/** Statuses that release the reserved stock (the pieces are back or never left). */
export const STOCK_RELEASED_STATUSES: OrderStatus[] = ["cancelled", "returned"];

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as string[]).includes(value);
}
