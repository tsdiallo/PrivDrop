// Historique de commandes côté client (localStorage).
//
// Sert la page de confirmation aujourd'hui et l'espace client demain.
// En V2 (headless Shopify / backend), cet historique sera servi par l'API
// et ce module deviendra un simple cache local.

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

export function getOrders(): Order[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Order[]) : [];
  } catch {
    return [];
  }
}

export function getOrder(reference: string): Order | undefined {
  return getOrders().find((o) => o.reference === reference);
}

export function saveOrder(order: Order): void {
  try {
    const orders = [order, ...getOrders().filter((o) => o.reference !== order.reference)];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    /* stockage indisponible : la confirmation s'affichera sans détail */
  }
}
