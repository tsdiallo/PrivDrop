import { db } from "./db";
import {
  consumeCouponReservation,
  releaseCouponReservation,
} from "./coupons";
import { getOrderByReference, type AdminRole, type OrderStatus, type ServerOrder } from "./orders-server";

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

function canTransition(role: AdminRole, from: OrderStatus, to: OrderStatus): boolean {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) return false;
  if (from === "pending" || to === "cancelled") {
    return role === "manager" || role === "owner";
  }
  return true;
}

export type AdminOrderUpdateResult =
  | { kind: "updated"; order: ServerOrder; paidNow: boolean; shippedNow: boolean }
  | { kind: "missing" }
  | { kind: "forbidden" }
  | { kind: "invalid-transition" };

export async function updateOrderAsAdmin(
  reference: string,
  patch: Partial<Pick<ServerOrder, "status" | "tracking" | "internalNotes">>,
  role: AdminRole,
): Promise<AdminOrderUpdateResult> {
  const transitionResult = await db.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { reference } });
    if (!existing) return { kind: "missing" } as const;

    const from = existing.status as OrderStatus;
    const to = patch.status;
    if (to && to !== from) {
      if (!ALLOWED_TRANSITIONS[from].includes(to)) {
        return { kind: "invalid-transition" } as const;
      }
      if (!canTransition(role, from, to)) {
        return { kind: "forbidden" } as const;
      }
    }

    const paidNow = from === "pending" && to === "paid";
    const shippedNow = from === "paid" && to === "shipped";
    await tx.order.update({
      where: { id: existing.id },
      data: {
        ...(to ? { status: to } : {}),
        ...(patch.tracking !== undefined ? { tracking: patch.tracking } : {}),
        ...(patch.internalNotes !== undefined ? { internalNotes: patch.internalNotes } : {}),
        ...(paidNow ? { paidAt: new Date() } : {}),
        ...(shippedNow ? { shippedAt: new Date() } : {}),
        ...(from === "shipped" && to === "delivered" ? { deliveredAt: new Date() } : {}),
        ...(to === "cancelled" ? { cancelledAt: new Date() } : {}),
      },
    });

    if (paidNow) {
      await tx.payment.updateMany({
        where: { orderId: existing.id, status: "pending" },
        data: { status: "paid" },
      });
      await consumeCouponReservation(tx, existing.id);
      await tx.emailEvent.upsert({
        where: { orderId_type: { orderId: existing.id, type: "order_paid" } },
        create: { orderId: existing.id, type: "order_paid" },
        update: {},
      });
    }
    if (from === "pending" && to === "cancelled") {
      await tx.payment.updateMany({
        where: { orderId: existing.id, status: "pending" },
        data: { status: "cancelled" },
      });
      await releaseCouponReservation(tx, existing.id);
    }
    if (shippedNow) {
      await tx.emailEvent.upsert({
        where: { orderId_type: { orderId: existing.id, type: "order_shipped" } },
        create: { orderId: existing.id, type: "order_shipped" },
        update: {},
      });
    }
    return { kind: "updated", paidNow, shippedNow } as const;
  });

  if (transitionResult.kind !== "updated") return transitionResult;
  const order = await getOrderByReference(reference);
  if (!order) return { kind: "missing" };
  return { ...transitionResult, order };
}
