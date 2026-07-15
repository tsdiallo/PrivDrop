// Registre des commandes côté serveur (Prisma).
//
// Alimenté par /api/checkout à la création de session, puis mis à jour par
// les webhooks de paiement (Stripe / CinetPay) et par le back office
// (expédition, suivi). Les lignes portent un snapshot du titre et du prix
// à l'achat : les changements ultérieurs du catalogue ne les affectent pas.

import type {
  Order as OrderRow,
  OrderItem as OrderItemRow,
  ReturnRequest as ReturnRow,
} from "@prisma/client";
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
  internalNotes: string;
  couponCode: string | null;
  discountEur: number;
  returnRequest: ReturnRequestData | null;
}

export type ReturnStatus = "requested" | "approved" | "refused" | "refunded";

export interface ReturnRequestData {
  id: string;
  status: ReturnStatus;
  reason: string;
  adminNotes: string;
  createdAt: string;
}

const orderInclude = {
  items: true,
  returnRequests: { orderBy: { createdAt: "desc" as const }, take: 1 },
};

function mapOrder(
  row: OrderRow & { items: OrderItemRow[]; returnRequests?: ReturnRow[] },
): ServerOrder {
  const ret = row.returnRequests?.[0];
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
    lines: row.items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      title: item.title,
      variantTitle: item.variantTitle,
      qty: item.qty,
      priceEur: item.priceEur,
    })),
    subtotalEur: row.subtotalEur,
    shippingEur: row.shippingEur,
    totalEur: row.totalEur,
    tracking: row.tracking,
    internalNotes: row.internalNotes,
    couponCode: row.couponCode,
    discountEur: row.discountEur,
    returnRequest: ret
      ? {
          id: ret.id,
          status: ret.status as ReturnStatus,
          reason: ret.reason,
          adminNotes: ret.adminNotes,
          createdAt: ret.createdAt.toISOString(),
        }
      : null,
  };
}

export async function listOrders(): Promise<ServerOrder[]> {
  const rows = await db.order.findMany({
    include: orderInclude,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapOrder);
}

export async function getOrderByReference(reference: string): Promise<ServerOrder | undefined> {
  const row = await db.order.findUnique({ where: { reference }, include: orderInclude });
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
  couponCode?: string | null;
  discountEur?: number;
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
      couponCode: input.couponCode ?? null,
      discountEur: input.discountEur ?? 0,
      items: {
        create: input.lines.map((line) => ({
          productId: line.productId,
          variantId: "variantId" in line ? line.variantId : null,
          title: line.title,
          variantTitle: "variantTitle" in line ? line.variantTitle : null,
          qty: line.qty,
          priceEur: line.priceEur,
        })),
      },
    },
    include: orderInclude,
  });
  return mapOrder(row);
}

export async function updateOrder(
  reference: string,
  patch: Partial<Pick<ServerOrder, "status" | "tracking" | "internalNotes">>,
): Promise<ServerOrder | undefined> {
  const existing = await db.order.findUnique({ where: { reference } });
  if (!existing) return undefined;
  const row = await db.order.update({
    where: { reference },
    data: patch,
    include: orderInclude,
  });
  return mapOrder(row);
}

/**
 * Transition atomique pending → paid. Une relivraison ou deux webhooks
 * concurrents ne consomment le coupon et n'envoient l'e-mail qu'une fois.
 */
export async function markOrderPaid(reference: string): Promise<ServerOrder | undefined> {
  return db.$transaction(async (tx) => {
    const transition = await tx.order.updateMany({
      where: { reference, status: "pending" },
      data: { status: "paid" },
    });
    if (transition.count !== 1) return undefined;

    const row = await tx.order.findUnique({ where: { reference }, include: orderInclude });
    if (!row) return undefined;
    if (row.couponCode) {
      await tx.coupon.updateMany({
        where: { code: row.couponCode },
        data: { usedCount: { increment: 1 } },
      });
    }
    return mapOrder(row);
  });
}

/** Transition atomique pending → cancelled, sans écraser un paiement confirmé. */
export async function cancelPendingOrder(reference: string): Promise<boolean> {
  const transition = await db.order.updateMany({
    where: { reference, status: "pending" },
    data: { status: "cancelled" },
  });
  return transition.count === 1;
}

// --- Retours ---

export async function createReturnRequest(
  reference: string,
  reason: string,
): Promise<ReturnRequestData | undefined> {
  const order = await db.order.findUnique({
    where: { reference },
    include: { returnRequests: { where: { status: { in: ["requested", "approved"] } } } },
  });
  if (!order || order.returnRequests.length > 0) return undefined;
  const row = await db.returnRequest.create({
    data: { orderId: order.id, reason },
  });
  return {
    id: row.id,
    status: row.status as ReturnStatus,
    reason: row.reason,
    adminNotes: row.adminNotes,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function updateReturnRequest(
  id: string,
  patch: { status?: ReturnStatus; adminNotes?: string },
): Promise<boolean> {
  const existing = await db.returnRequest.findUnique({ where: { id } });
  if (!existing) return false;
  await db.returnRequest.update({ where: { id }, data: patch });
  return true;
}
