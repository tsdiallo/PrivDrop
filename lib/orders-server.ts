import { randomBytes } from "node:crypto";
import {
  Prisma,
  type Order as OrderRow,
  type OrderItem as OrderItemRow,
  type ReturnRequest as ReturnRow,
} from "@prisma/client";
import { db } from "./db";
import { centsToEur, xofFromEurCents } from "./money";
import {
  CouponError,
  consumeCouponReservation,
  releaseCouponReservation,
  reserveCoupon,
} from "./coupons";
import type {
  CheckoutCustomer,
  CheckoutSession,
  PaymentMethod,
  PaymentProvider,
} from "./payments";

export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";
export type AdminRole = "owner" | "manager" | "support";
export type ReturnStatus = "requested" | "approved" | "refused" | "refunded";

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
  demo: boolean;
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
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  returnRequest: ReturnRequestData | null;
}

export interface ReturnRequestData {
  id: string;
  status: ReturnStatus;
  reason: string;
  adminNotes: string;
  createdAt: string;
}

const orderInclude = {
  items: true,
  payment: true,
  returnRequests: { orderBy: { createdAt: "desc" as const }, take: 1 },
};

type OrderWithRelations = OrderRow & {
  items: OrderItemRow[];
  returnRequests?: ReturnRow[];
};

function mapOrder(row: OrderWithRelations): ServerOrder {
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
      priceEur: centsToEur(item.priceCents),
    })),
    subtotalEur: centsToEur(row.subtotalCents),
    shippingEur: centsToEur(row.shippingCents),
    totalEur: centsToEur(row.totalCents),
    tracking: row.tracking,
    internalNotes: row.internalNotes,
    couponCode: row.couponCode,
    discountEur: centsToEur(row.discountCents),
    paidAt: row.paidAt?.toISOString() ?? null,
    shippedAt: row.shippedAt?.toISOString() ?? null,
    deliveredAt: row.deliveredAt?.toISOString() ?? null,
    cancelledAt: row.cancelledAt?.toISOString() ?? null,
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

export function newOrderReference(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const entropy = randomBytes(6).toString("hex").toUpperCase();
  return `PD-${stamp}-${entropy}`;
}

export async function listOrders(): Promise<ServerOrder[]> {
  const rows = await db.order.findMany({ include: orderInclude, orderBy: { createdAt: "desc" } });
  return rows.map(mapOrder);
}

export async function getOrderByReference(reference: string): Promise<ServerOrder | undefined> {
  const row = await db.order.findUnique({ where: { reference }, include: orderInclude });
  return row ? mapOrder(row) : undefined;
}

function expectedProvider(method: PaymentMethod): Exclude<PaymentProvider, "demo"> {
  return method === "card" ? "stripe" : "cinetpay";
}

function expectedPayment(totalCents: number, method: PaymentMethod): { amount: number; currency: string } {
  return method === "card"
    ? { amount: totalCents, currency: "EUR" }
    : { amount: xofFromEurCents(totalCents), currency: "XOF" };
}

export async function createPendingOrder(input: {
  reference: string;
  userId: string | null;
  method: PaymentMethod;
  customer: CheckoutCustomer;
  lines: Array<{
    productId: string;
    variantId: string | null;
    title: string;
    variantTitle: string | null;
    qty: number;
    priceCents: number;
  }>;
  subtotalCents: number;
  shippingCents: number;
  couponCodeRaw?: string | null;
}): Promise<ServerOrder> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await db.$transaction(
        async (tx) => {
          const created = await tx.order.create({
            data: {
              reference: input.reference,
              status: "pending",
              demo: false,
              userId: input.userId,
              method: input.method,
              custName: input.customer.name,
              custEmail: input.customer.email,
              custAddress: input.customer.address,
              custCity: input.customer.city,
              custCountry: input.customer.country,
              custPhone: input.customer.phone,
              subtotalCents: input.subtotalCents,
              shippingCents: input.shippingCents,
              totalCents: input.subtotalCents + input.shippingCents,
              items: {
                create: input.lines.map((line) => ({
                  productId: line.productId,
                  variantId: line.variantId,
                  title: line.title,
                  variantTitle: line.variantTitle,
                  qty: line.qty,
                  priceCents: line.priceCents,
                })),
              },
            },
          });

          let couponCode: string | null = null;
          let discountCents = 0;
          if (input.couponCodeRaw) {
            const reservation = await reserveCoupon(tx, {
              codeRaw: input.couponCodeRaw,
              subtotalCents: input.subtotalCents,
              orderId: created.id,
            });
            couponCode = reservation.code;
            discountCents = reservation.discountCents;
          }
          const totalCents = Math.max(
            0,
            input.subtotalCents - discountCents + input.shippingCents,
          );
          const payment = expectedPayment(totalCents, input.method);
          await tx.order.update({
            where: { id: created.id },
            data: { couponCode, discountCents, totalCents },
          });
          await tx.payment.create({
            data: {
              orderId: created.id,
              provider: expectedProvider(input.method),
              amount: payment.amount,
              currency: payment.currency,
            },
          });
          const row = await tx.order.findUniqueOrThrow({
            where: { id: created.id },
            include: orderInclude,
          });
          return mapOrder(row);
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        attempt === 0 &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        continue;
      }
      throw error;
    }
  }
  throw new Error("Impossible de créer la commande");
}

export async function attachCheckoutSession(
  reference: string,
  session: CheckoutSession,
): Promise<ServerOrder | undefined> {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { reference }, include: { payment: true } });
    if (!order?.payment || order.status !== "pending") return;
    await tx.payment.update({
      where: { orderId: order.id },
      data: {
        provider: session.provider,
        providerSessionId: session.providerSessionId,
        providerTransactionId: session.providerTransactionId,
        checkoutUrl: session.url,
        amount: session.amount,
        currency: session.currency,
      },
    });
    if (session.demo) {
      await tx.order.update({ where: { id: order.id }, data: { demo: true } });
    }
  });
  return getOrderByReference(reference);
}

export type PaymentConfirmation = {
  provider: PaymentProvider;
  externalEventId: string;
  amount: number;
  currency: string;
  providerSessionId?: string | null;
  providerTransactionId?: string | null;
};

export type PaymentConfirmationResult =
  | { kind: "paid"; order: ServerOrder; shouldSendEmail: boolean }
  | { kind: "duplicate"; order?: ServerOrder }
  | { kind: "missing" }
  | { kind: "mismatch"; reason: string }
  | { kind: "ignored"; order?: ServerOrder };

export async function confirmOrderPayment(
  reference: string,
  confirmation: PaymentConfirmation,
): Promise<PaymentConfirmationResult> {
  try {
    return await db.$transaction(
      async (tx) => {
        const order = await tx.order.findUnique({
          where: { reference },
          include: { ...orderInclude, payment: true },
        });
        if (!order?.payment) return { kind: "missing" } as const;
        if (order.status !== "pending") {
          return { kind: "duplicate", order: mapOrder(order) } as const;
        }
        if (order.payment.provider !== confirmation.provider) {
          return { kind: "mismatch", reason: "Prestataire inattendu" } as const;
        }
        if (
          order.payment.amount !== confirmation.amount ||
          order.payment.currency.toUpperCase() !== confirmation.currency.toUpperCase()
        ) {
          return { kind: "mismatch", reason: "Montant ou devise incohérent" } as const;
        }
        if (
          order.payment.providerSessionId &&
          confirmation.providerSessionId &&
          order.payment.providerSessionId !== confirmation.providerSessionId
        ) {
          return { kind: "mismatch", reason: "Session prestataire incohérente" } as const;
        }

        await tx.webhookEvent.create({
          data: { provider: confirmation.provider, externalId: confirmation.externalEventId },
        });
        const transition = await tx.order.updateMany({
          where: { id: order.id, status: "pending" },
          data: { status: "paid", paidAt: new Date() },
        });
        if (transition.count !== 1) {
          return { kind: "duplicate", order: mapOrder(order) } as const;
        }
        await tx.payment.update({
          where: { orderId: order.id },
          data: {
            status: "paid",
            providerSessionId:
              confirmation.providerSessionId ?? order.payment.providerSessionId,
            providerTransactionId:
              confirmation.providerTransactionId ?? order.payment.providerTransactionId,
          },
        });
        await consumeCouponReservation(tx, order.id);
        const email = await tx.emailEvent.upsert({
          where: { orderId_type: { orderId: order.id, type: "order_paid" } },
          create: { orderId: order.id, type: "order_paid" },
          update: {},
        });
        const updated = await tx.order.findUniqueOrThrow({
          where: { id: order.id },
          include: orderInclude,
        });
        return {
          kind: "paid",
          order: mapOrder(updated),
          shouldSendEmail: email.status !== "sent",
        } as const;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { kind: "duplicate", order: await getOrderByReference(reference) };
    }
    throw error;
  }
}

export async function cancelPendingOrder(reference: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { reference } });
    if (!order || order.status !== "pending") return false;
    const transition = await tx.order.updateMany({
      where: { id: order.id, status: "pending" },
      data: { status: "cancelled", cancelledAt: new Date() },
    });
    if (transition.count !== 1) return false;
    await tx.payment.updateMany({
      where: { orderId: order.id, status: "pending" },
      data: { status: "cancelled" },
    });
    await releaseCouponReservation(tx, order.id);
    return true;
  });
}

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

function canRoleTransition(role: AdminRole, from: OrderStatus, to: OrderStatus): boolean {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) return false;
  if (from === "pending" || to === "cancelled") return role === "owner" || role === "manager";
  return true;
}

export type UpdateOrderResult =
  | { kind: "updated"; order: ServerOrder; shippedNow: boolean }
  | { kind: "missing" }
  | { kind: "forbidden" }
  | { kind: "invalid-transition" };

export async function updateOrder(
  reference: string,
  patch: Partial<Pick<ServerOrder, "status" | "tracking" | "internalNotes">>,
  role: AdminRole = "support",
): Promise<UpdateOrderResult> {
  return db.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { reference } });
    if (!existing) return { kind: "missing" } as const;
    const from = existing.status as OrderStatus;
    const to = patch.status;
    if (to && to !== from) {
      if (!ALLOWED_TRANSITIONS[from].includes(to)) return { kind: "invalid-transition" } as const;
      if (!canRoleTransition(role, from, to)) return { kind: "forbidden" } as const;
    }

    const shippedNow = to === "shipped" && from !== "shipped";
    const statusDates = to
      ? {
          ...(to === "paid" && !existing.paidAt ? { paidAt: new Date() } : {}),
          ...(to === "shipped" && !existing.shippedAt ? { shippedAt: new Date() } : {}),
          ...(to === "delivered" && !existing.deliveredAt ? { deliveredAt: new Date() } : {}),
          ...(to === "cancelled" && !existing.cancelledAt ? { cancelledAt: new Date() } : {}),
        }
      : {};
    await tx.order.update({
      where: { id: existing.id },
      data: {
        ...(to ? { status: to } : {}),
        ...(patch.tracking !== undefined ? { tracking: patch.tracking } : {}),
        ...(patch.internalNotes !== undefined ? { internalNotes: patch.internalNotes } : {}),
        ...statusDates,
      },
    });
    if (to === "cancelled" && from === "pending") {
      await releaseCouponReservation(tx, existing.id);
      await tx.payment.updateMany({
        where: { orderId: existing.id, status: "pending" },
        data: { status: "cancelled" },
      });
    }
    if (shippedNow) {
      await tx.emailEvent.upsert({
        where: { orderId_type: { orderId: existing.id, type: "order_shipped" } },
        create: { orderId: existing.id, type: "order_shipped" },
        update: {},
      });
    }
    const row = await tx.order.findUniqueOrThrow({ where: { id: existing.id }, include: orderInclude });
    return { kind: "updated", order: mapOrder(row), shippedNow } as const;
  });
}

const RETURN_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export type CreateReturnResult =
  | { kind: "created"; request: ReturnRequestData }
  | { kind: "missing" }
  | { kind: "not-delivered" }
  | { kind: "expired" }
  | { kind: "duplicate" };

export async function createReturnRequest(
  reference: string,
  reason: string,
): Promise<CreateReturnResult> {
  try {
    return await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { reference } });
      if (!order) return { kind: "missing" } as const;
      if (order.status !== "delivered" || !order.deliveredAt) {
        return { kind: "not-delivered" } as const;
      }
      if (Date.now() - order.deliveredAt.getTime() > RETURN_WINDOW_MS) {
        return { kind: "expired" } as const;
      }
      const row = await tx.returnRequest.create({
        data: { orderId: order.id, reason, activeSlot: 1 },
      });
      return {
        kind: "created",
        request: {
          id: row.id,
          status: row.status as ReturnStatus,
          reason: row.reason,
          adminNotes: row.adminNotes,
          createdAt: row.createdAt.toISOString(),
        },
      } as const;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { kind: "duplicate" };
    }
    throw error;
  }
}

export async function updateReturnRequest(
  id: string,
  patch: { status?: ReturnStatus; adminNotes?: string },
): Promise<boolean> {
  const existing = await db.returnRequest.findUnique({ where: { id } });
  if (!existing) return false;
  await db.returnRequest.update({
    where: { id },
    data: {
      ...patch,
      ...(patch.status
        ? { activeSlot: ["requested", "approved"].includes(patch.status) ? 1 : null }
        : {}),
    },
  });
  return true;
}

export { CouponError };
