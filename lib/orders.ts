// Historique de commandes côté client (localStorage).
//
// Sert de cache local pour la page de confirmation. La source de vérité du
// statut reste l'API serveur et les webhooks des prestataires.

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

export function getOrders(): Order[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const value: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(value) ? (value as Order[]) : [];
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
    /* stockage indisponible */
  }
}

export function saveOrder(order: Order): void {
  try {
    const orders = [order, ...getOrders().filter((item) => item.reference !== order.reference)];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    // Le checkout appelle clear() avant la redirection externe. Ce marqueur
    // empêche de perdre le panier tant que le webhook n'a pas confirmé le paiement.
    window.localStorage.setItem(PENDING_CHECKOUT_KEY, order.reference);
  } catch {
    /* stockage indisponible : la confirmation s'affichera sans détail */
  }
}
