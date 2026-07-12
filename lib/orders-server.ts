// Registre des commandes côté serveur (data/orders.json, hors git).
//
// Alimenté par /api/checkout à la création de session, puis mis à jour par
// les webhooks de paiement (Stripe / CinetPay) et par le back office
// (expédition, suivi). Même remarque que lib/settings.ts : en production
// multi-instance ou serverless, remplacer le fichier par une base de données.

import { promises as fs } from "fs";
import path from "path";
import type { CheckoutCustomer, PaymentMethod } from "./payments";

export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

export interface ServerOrderLine {
  productId: string;
  title: string;
  qty: number;
  priceEur: number;
}

export interface ServerOrder {
  reference: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  /** true si la session de paiement était simulée (aucun prestataire configuré). */
  demo: boolean;
  /** Compte client à l'origine de la commande, null pour une commande invité. */
  userId: string | null;
  method: PaymentMethod;
  customer: CheckoutCustomer;
  lines: ServerOrderLine[];
  subtotalEur: number;
  shippingEur: number;
  totalEur: number;
  tracking: string | null;
}

const DATA_FILE = path.join(process.cwd(), "data", "orders.json");

async function readAll(): Promise<ServerOrder[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(raw) as ServerOrder[];
  } catch {
    return [];
  }
}

async function writeAll(orders: ServerOrder[]): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(orders, null, 2), "utf8");
}

export async function listOrders(): Promise<ServerOrder[]> {
  return readAll();
}

export async function getOrderByReference(reference: string): Promise<ServerOrder | undefined> {
  return (await readAll()).find((o) => o.reference === reference);
}

export async function createOrder(
  order: Omit<ServerOrder, "createdAt" | "updatedAt" | "tracking">,
): Promise<ServerOrder> {
  const now = new Date().toISOString();
  const full: ServerOrder = { ...order, createdAt: now, updatedAt: now, tracking: null };
  const orders = await readAll();
  await writeAll([full, ...orders.filter((o) => o.reference !== order.reference)]);
  return full;
}

export async function updateOrder(
  reference: string,
  patch: Partial<Pick<ServerOrder, "status" | "tracking">>,
): Promise<ServerOrder | undefined> {
  const orders = await readAll();
  const index = orders.findIndex((o) => o.reference === reference);
  if (index === -1) return undefined;
  orders[index] = { ...orders[index], ...patch, updatedAt: new Date().toISOString() };
  await writeAll(orders);
  return orders[index];
}
