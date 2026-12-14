export type CheckoutDetails = {
  first: string;
  last: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  governorate: string;
  postal: string;
  landmark: string;
};

export type RecentOrder = {
  id: string;
  email: string;
  phone?: string;
  total: number;
  createdAt: string;
  items: number;
};

const DETAILS_KEY = "tarvo_checkout_details_v1";
const RECENT_KEY = "tarvo_recent_orders_v1";
const MAX_RECENT = 6;

function read(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode / storage full — checkout still works */
  }
}

function str(value: unknown, max = 300) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function loadDetails(): CheckoutDetails | null {
  const raw = read(DETAILS_KEY);
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const details: CheckoutDetails = {
    first: str(value.first, 80),
    last: str(value.last, 80),
    email: str(value.email, 160),
    phone: str(value.phone, 30),
    address: str(value.address, 300),
    city: str(value.city, 80),
    governorate: str(value.governorate, 80),
    postal: str(value.postal, 20),
    landmark: str(value.landmark, 200),
  };
  return Object.values(details).some(Boolean) ? details : null;
}

export function saveDetails(details: CheckoutDetails) {
  write(DETAILS_KEY, details);
}

export function clearDetails() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DETAILS_KEY);
  } catch {
    /* ignore */
  }
}

export function loadRecentOrders(): RecentOrder[] {
  const raw = read(RECENT_KEY);
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry): RecentOrder | null => {
      if (!entry || typeof entry !== "object") return null;
      const value = entry as Record<string, unknown>;
      const id = str(value.id, 40).toUpperCase();
      const email = str(value.email, 160);
      const phone = str(value.phone, 30);
      const total = Number(value.total);
      const createdAt = str(value.createdAt, 40);
      const items = Number(value.items);
      if (!id || !email || !Number.isFinite(total) || !createdAt) return null;
      return {
        id,
        email,
        phone,
        total,
        createdAt,
        items: Number.isFinite(items) ? items : 0,
      };
    })
    .filter((entry): entry is RecentOrder => Boolean(entry))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, MAX_RECENT);
}

export function addRecentOrder(order: RecentOrder) {
  const clean: RecentOrder = {
    id: str(order.id, 40).toUpperCase(),
    email: str(order.email, 160),
    phone: str(order.phone, 30),
    total: Number(order.total) || 0,
    createdAt: order.createdAt || new Date().toISOString(),
    items: Number(order.items) || 0,
  };
  if (!clean.id || !clean.email) return;
  const existing = loadRecentOrders().find((o) => o.id === clean.id);
  if (!clean.phone && existing?.phone) clean.phone = existing.phone;
  const next = [clean, ...loadRecentOrders().filter((o) => o.id !== clean.id)]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, MAX_RECENT);
  write(RECENT_KEY, next);
}

export function clearRecentOrders() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENT_KEY);
  } catch {
    /* ignore */
  }
}
