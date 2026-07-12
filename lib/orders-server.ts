// Registre des commandes côté serveur (Prisma).
//
// Alimenté par /api/checkout à la création de session, puis mis à jour par
// les webhooks de paiement (Stripe / CinetPay) et par le back office
// (expédition, suivi). Les lignes portent un snapshot du titre et du prix
// à l'achat : les changements ultérieurs du catalogue ne les affectent pas.

import type { Order as OrderRow, OrderItem as OrderItemRow } from "@prisma/client";
import { db } from "./db";
import type { CheckoutCustomer, PaymentMethod } from "./payments";

export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

export interface ServerOrderLine {
  productId: string;
  variantId: string | null;
  title: string;
  variantTitle: string | null;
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

function mapOrder(row: OrderRow & { items: OrderItemRow[] }): ServerOrder {
  return {
    reference: row.reference,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    status: row.status as OrderStatus,
    demo: row.demo,
    userId: row.userId,
    method: row.method as PaymentMethod,
    customer: {
      name: row.custName,
      email: row.custEmail,
      address: row.custAddress,
      city: row.custCity,
      country: row.custCountry,
      phone: row.custPhone,
    },
    lines: row.items.map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      title: i.title,
      variantTitle: i.variantTitle,
      qty: i.qty,
      priceEur: i.priceEur,
    })),
    subtotalEur: row.subtotalEur,
    shippingEur: row.shippingEur,
    totalEur: row.totalEur,
    tracking: row.tracking,
  };
}

export async function listOrders(): Promise<ServerOrder[]> {
  const rows = await db.order.findMany({
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapOrder);
}

export async function getOrderByReference(reference: string): Promise<ServerOrder | undefined> {
  const row = await db.order.findUnique({ where: { reference }, include: { items: true } });
  return row ? mapOrder(row) : undefined;
}

export async function createOrder(input: {
  reference: string;
  status: OrderStatus;
  demo: boolean;
  userId: string | null;
  method: PaymentMethod;
  customer: CheckoutCustomer;
  lines: Omit<ServerOrderLine, "variantId" | "variantTitle">[] | ServerOrderLine[];
  subtotalEur: number;
  shippingEur: number;
  totalEur: number;
}): Promise<ServerOrder> {
  const row = await db.order.create({
    data: {
      reference: input.reference,
      status: input.status,
      demo: input.demo,
      userId: input.userId,
      method: input.method,
      custName: input.customer.name,
      custEmail: input.customer.email,
      custAddress: input.customer.address,
      custCity: input.customer.city,
      custCountry: input.customer.country,
      custPhone: input.customer.phone,
      subtotalEur: input.subtotalEur,
      shippingEur: input.shippingEur,
      totalEur: input.totalEur,
      items: {
        create: input.lines.map((l) => ({
          productId: l.productId,
          variantId: "variantId" in l ? l.variantId : null,
          title: l.title,
          variantTitle: "variantTitle" in l ? l.variantTitle : null,
          qty: l.qty,
          priceEur: l.priceEur,
        })),
      },
    },
    include: { items: true },
  });
  return mapOrder(row);
}

export async function updateOrder(
  reference: string,
  patch: Partial<Pick<ServerOrder, "status" | "tracking">>,
): Promise<ServerOrder | undefined> {
  const existing = await db.order.findUnique({ where: { reference } });
  if (!existing) return undefined;
  const row = await db.order.update({
    where: { reference },
    data: patch,
    include: { items: true },
  });
  return mapOrder(row);
}
