import type { Bi } from "@/lib/data";

export type OrderStatus =
  | "new"
  | "packed"
  | "shipped"
  | "in_transit"
  | "delivered"
  | "returned"
  | "cancelled";

export type PaymentStatus = "demo" | "pending" | "paid" | "cod" | "refunded";

export type OrderStatusEvent = { status: OrderStatus; at: string };

/** Why a returned order came back (owner picks when marking it returned). */
export type ReturnReason =
  | "refused"
  | "no_answer"
  | "wrong_address"
  | "changed_mind"
  | "damaged"
  | "courier_return"
  | "other";

export const RETURN_REASONS: ReturnReason[] = [
  "refused",
  "no_answer",
  "wrong_address",
  "changed_mind",
  "damaged",
  "courier_return",
  "other",
];

export type OrderReturnInfo = {
  reason: ReturnReason;
  note?: string;
  at: string;
};

/** Protection-engine outcome stored on risky orders (blacklisted are blocked outright). */
export type OrderRiskFlag =
  | "first_order_cod_cap"
  | "high_value_cod"
  | "repeat_customer"
  | "high_return_rate"
  | "possible_duplicate";

export type OrderRisk = {
  level: "watch" | "high";
  flags: OrderRiskFlag[];
  evaluatedAt: string;
};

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
  /** Set by the protection engine when an order looks risky. */
  risk?: OrderRisk;
  /** Set when the order is marked returned (refused / unreachable…). */
  returnInfo?: OrderReturnInfo;
  /** Manual wallet snapshot (payment "wallet", mode "manual"). */
  walletNumber?: string;
  walletName?: string;
  /** Transfer screenshot uploaded by the customer from the success page. */
  paymentProof?: { image: string; uploadedAt: string };
  /** When the automatic review-invite email was sent. */
  reviewRequestedAt?: string;
};

/** Fields safe to show to the customer who proves they own the order. */
export type PublicOrder = Omit<Order, "emails" | "mode" | "paymentProof">;
