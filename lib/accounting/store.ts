import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Accounting store: suppliers, purchases, treasury accounts and entries.
 * Same dual-backend pattern as the orders/catalog stores:
 * - Supabase (production): single `accounting` row (id "main") holding
 *   { suppliers, purchases, accounts, entries } as JSON.
 * - Local file fallback: `.data/accounting.json`.
 * Customers and profit are derived from orders + catalog cost prices
 * in the API route, not stored here.
 */

export type Supplier = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
  openingBalance: number; // amount owed TO the supplier at the start (payable)
};

export type PurchaseLine = {
  desc: string;
  qty: number;
  unitCost: number;
  productId?: string;
};

export type RecurringExpense = {
  id: string;
  label: string;
  amount: number;
  accountId: string;
  category: string;
  dayOfMonth: number; // 1-28
  active: boolean;
  lastRun?: string; // YYYY-MM
};

export type Purchase = {
  id: string;
  supplierId: string;
  date: string; // YYYY-MM-DD
  lines: PurchaseLine[];
  shippingCost: number;
  paidAmount: number;
  notes?: string;
};

export type TreasuryAccount = {
  id: string;
  name: string;
  openingBalance: number;
};

export type TreasuryEntry = {
  id: string;
  accountId: string;
  direction: "in" | "out";
  amount: number;
  category: string;
  date: string;
  note?: string;
};

export type AccountingState = {
  suppliers: Supplier[];
  purchases: Purchase[];
  accounts: TreasuryAccount[];
  entries: TreasuryEntry[];
  recurring: RecurringExpense[];
};

export function purchaseTotal(p: Purchase): number {
  const lines = p.lines.reduce((n, l) => n + l.qty * l.unitCost, 0);
  return round2(lines + (p.shippingCost || 0));
}

function round2(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}

function defaultState(): AccountingState {
  return {
    suppliers: [],
    purchases: [],
    accounts: [
      { id: "acc-cash", name: "الخزنة", openingBalance: 0 },
      { id: "acc-bank", name: "البنك", openingBalance: 0 },
    ],
    entries: [],
    recurring: [],
  };
}

const DATA_DIR = process.env.ORDERS_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "accounting.json");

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

function str(v: unknown, max = 300): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function num(v: unknown): number {
  return round2(Math.max(0, Number(v) || 0));
}

function sanitizeState(input: unknown): AccountingState {
  const base = defaultState();
  if (!input || typeof input !== "object") return base;
  const r = input as Record<string, unknown>;

  const suppliersRaw = Array.isArray(r.suppliers) ? r.suppliers : [];
  const suppliers: Supplier[] = suppliersRaw.map((s, i) => {
    const o = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
    return {
      id: str(o.id, 60) || `sup-${i}`,
      name: str(o.name, 120),
      phone: str(o.phone, 40) || undefined,
      email: str(o.email, 160) || undefined,
      notes: str(o.notes, 500) || undefined,
      openingBalance: num(o.openingBalance),
    };
  }).filter((s) => s.name);

  const purchasesRaw = Array.isArray(r.purchases) ? r.purchases : [];
  const purchases: Purchase[] = purchasesRaw.map((p, i) => {
    const o = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    const linesRaw = Array.isArray(o.lines) ? o.lines : [];
    const lines: PurchaseLine[] = linesRaw.map((l) => {
      const lo = (l && typeof l === "object" ? l : {}) as Record<string, unknown>;
      return {
        desc: str(lo.desc, 200),
        qty: Math.max(0, Math.floor(Number(lo.qty) || 0)),
        unitCost: num(lo.unitCost),
        productId: str(lo.productId, 60) || undefined,
      };
    }).filter((l) => l.desc || l.qty > 0);
    return {
      id: str(o.id, 60) || `pur-${i}`,
      supplierId: str(o.supplierId, 60),
      date: str(o.date, 20) || new Date().toISOString().slice(0, 10),
      lines,
      shippingCost: num(o.shippingCost),
      paidAmount: num(o.paidAmount),
      notes: str(o.notes, 500) || undefined,
    };
  });

  const accountsRaw = Array.isArray(r.accounts) ? r.accounts : [];
  const accounts: TreasuryAccount[] = accountsRaw.map((a, i) => {
    const o = (a && typeof a === "object" ? a : {}) as Record<string, unknown>;
    return {
      id: str(o.id, 60) || `acc-${i}`,
      name: str(o.name, 120) || `Account ${i + 1}`,
      openingBalance: num(o.openingBalance),
    };
  });
  if (!accounts.length) accounts.push(...defaultState().accounts);

  const entriesRaw = Array.isArray(r.entries) ? r.entries : [];
  const entries: TreasuryEntry[] = entriesRaw.map((e, i) => {
    const o = (e && typeof e === "object" ? e : {}) as Record<string, unknown>;
    return {
      id: str(o.id, 60) || `ent-${i}`,
      accountId: str(o.accountId, 60),
      direction: o.direction === "out" ? "out" : "in",
      amount: num(o.amount),
      category: str(o.category, 80) || "أخرى",
      date: str(o.date, 20) || new Date().toISOString().slice(0, 10),
      note: str(o.note, 500) || undefined,
    };
  });

  const recurringRaw = Array.isArray(r.recurring) ? r.recurring : [];
  const recurring: RecurringExpense[] = recurringRaw.map((rec, i) => {
    const o = (rec && typeof rec === "object" ? rec : {}) as Record<string, unknown>;
    const day = Math.floor(Number(o.dayOfMonth) || 1);
    return {
      id: str(o.id, 60) || `rec-${i}`,
      label: str(o.label, 160),
      amount: num(o.amount),
      accountId: str(o.accountId, 60),
      category: str(o.category, 80) || "أخرى",
      dayOfMonth: Math.min(28, Math.max(1, day)),
      active: o.active !== false,
      lastRun: str(o.lastRun, 20) || undefined,
    };
  }).filter((rec) => rec.label);

  return { suppliers, purchases, accounts, entries, recurring };
}

export async function getAccountingState(): Promise<AccountingState> {
  if (useSupabase) {
    try {
      const { data, error } = await db()
        .from("accounting")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      if (data?.data) return sanitizeState(data.data);
    } catch (error) {
      console.error("[accounting] supabase read failed, using defaults", error);
    }
    return defaultState();
  }

  try {
    const raw = await readFile(FILE, "utf8");
    return sanitizeState(JSON.parse(raw) as unknown);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("[accounting] file read failed", error);
    }
    return defaultState();
  }
}

export async function saveAccountingState(input: unknown): Promise<AccountingState> {
  const clean = sanitizeState(input);

  if (useSupabase) {
    const { error } = await db()
      .from("accounting")
      .upsert(
        {
          id: "main",
          data: clean,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );
    if (error) throw error;
    return clean;
  }

  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(
    tmp,
    JSON.stringify({ ...clean, updatedAt: new Date().toISOString() }),
    "utf8"
  );
  await rename(tmp, FILE);
  return clean;
}

/** Generate due recurring-expense entries for the current month (lazy, on read). */
export function applyRecurring(
  state: AccountingState,
  now: Date = new Date()
): { state: AccountingState; changed: boolean } {
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const today = now.getDate();
  let changed = false;
  const next: AccountingState = JSON.parse(JSON.stringify(state)) as AccountingState;
  for (const rec of next.recurring) {
    if (!rec.active || rec.lastRun === ym) continue;
    if (today < Math.min(rec.dayOfMonth, 28)) continue;
    const entryId = `ent-rec-${rec.id}-${ym}`;
    if (!next.entries.some((e) => e.id === entryId)) {
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const day = Math.min(rec.dayOfMonth, lastDay);
      next.entries.unshift({
        id: entryId,
        accountId: rec.accountId,
        direction: "out",
        amount: rec.amount,
        category: rec.category,
        date: `${ym}-${String(day).padStart(2, "0")}`,
        note: rec.label,
      });
    }
    rec.lastRun = ym;
    changed = true;
  }
  return { state: next, changed };
}
