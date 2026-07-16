import { z } from "zod";
import type { PaymentMethod } from "./payments";

export interface OrderLine {
  title: string;
  qty: number;
  priceEur: number;
  glyph: string;
  artFrom: string;
  artTo: string;
}

export interface Order {
  reference: string;
  createdAt: string;
  lines: OrderLine[];
  subtotalEur: number;
  shippingEur: number;
  totalEur: number;
  method: PaymentMethod;
  customer: { name: string; email: string; city: string; country: string };
}

const STORAGE_KEY = "privdrop-orders";
const PENDING_CHECKOUT_KEY = "privdrop-pending-checkout";
const MAX_CACHED_ORDERS = 20;

const orderSchema = z.object({
  reference: z.string().min(1).max(100),
  createdAt: z.string().datetime(),
  lines: z
    .array(
      z.object({
        title: z.string().max(300),
        qty: z.number().int().min(1).max(99),
        priceEur: z.number().finite().min(0).max(1_000_000),
        glyph: z.string().max(10),
        artFrom: z.string().max(50),
        artTo: z.string().max(50),
      }),
    )
    .max(100),
  subtotalEur: z.number().finite().min(0).max(10_000_000),
  shippingEur: z.number().finite().min(0).max(1_000_000),
  totalEur: z.number().finite().min(0).max(10_000_000),
  method: z.enum(["card", "momo"]),
  customer: z.object({
    name: z.string().max(120),
    email: z.string().email().max(254),
    city: z.string().max(120),
    country: z.string().max(120),
  }),
});

export function getOrders(): Order[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > 500_000) return [];
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .slice(0, MAX_CACHED_ORDERS)
      .map((candidate) => orderSchema.safeParse(candidate))
      .filter((result): result is z.ZodSafeParseSuccess<Order> => result.success)
      .map((result) => result.data);
  } catch {
    return [];
  }
}

export function getOrder(reference: string): Order | undefined {
  return getOrders().find((order) => order.reference === reference);
}

export function hasPendingCheckout(): boolean {
  try {
    return Boolean(window.localStorage.getItem(PENDING_CHECKOUT_KEY));
  } catch {
    return false;
  }
}

export function settleCheckout(reference: string): void {
  try {
    if (window.localStorage.getItem(PENDING_CHECKOUT_KEY) === reference) {
      window.localStorage.removeItem(PENDING_CHECKOUT_KEY);
    }
  } catch {
    // Stockage indisponible.
  }
}

export function saveOrder(order: Order): void {
  try {
    const parsed = orderSchema.parse(order);
    const orders = [
      parsed,
      ...getOrders().filter((item) => item.reference !== parsed.reference),
    ].slice(0, MAX_CACHED_ORDERS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    window.localStorage.setItem(PENDING_CHECKOUT_KEY, parsed.reference);
  } catch {
    // La confirmation serveur reste la source de vérité.
  }
}
