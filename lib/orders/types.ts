import type { Bi } from "@/lib/data";

export type OrderStatus =
  | "new"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "demo" | "pending" | "paid" | "cod" | "refunded";

export type OrderStatusEvent = { status: OrderStatus; at: string };

/** Courier details entered in the admin dashboard; shown to the customer. */
export type OrderShipment = {
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  /** Actual shipping cost paid to the courier company (EGP), if entered. */
  cost?: number;
  /** Latest mapped status reported by the courier company, if integrated. */
  courierStatus?: string;
  courierStatusRaw?: string;
  courierUpdatedAt?: string;
};

export type OrderItem = {
  id: string;
  slug: string;
  name: Bi;
  size: string;
  color: Bi;
  hex: string;
  qty: number;
  price: number;
};

export type OrderCustomer = {
  first: string;
  last: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  governorate: string;
  postal: string;
};

export type Order = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  mode: string;
  lang: "ar" | "en";
  items: OrderItem[];
  customer: OrderCustomer;
  delivery: "standard" | "express";
  payment: "card" | "wallet" | "cod";
  promo: string;
  note: string;
  whatsappOptIn?: boolean;
  idempotencyKey?: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  codFee: number;
  total: number;
  emails: {
    customer: boolean;
    owner: boolean;
  };
  collectedAt?: string;
  collectedAmount?: number;
  shipment?: OrderShipment;
  statusHistory?: OrderStatusEvent[];
};

/** Fields safe to show to the customer who proves they own the order. */
export type PublicOrder = Omit<Order, "emails" | "mode">;
