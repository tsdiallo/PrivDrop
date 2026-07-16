import type { Coupon, Prisma } from "@prisma/client";
import { db } from "./db";
import { centsToEur, eurToCents } from "./money";

export class CouponError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CouponError";
  }
}

export interface CouponCheck {
  valid: boolean;
  reason?: string;
  code?: string;
  discountEur?: number;
  label?: string;
}

export function describeCoupon(coupon: Coupon): string {
  return coupon.type === "percent"
    ? `-${coupon.value} %`
    : `-${centsToEur(coupon.value).toFixed(2)} €`;
}

export function couponDiscountCents(coupon: Coupon, subtotalCents: number): number {
  const raw =
    coupon.type === "percent"
      ? Math.round((subtotalCents * coupon.value) / 100)
      : coupon.value;
  return Math.min(Math.max(raw, 0), subtotalCents);
}

function validateCoupon(coupon: Coupon | null, subtotalCents: number, now: Date): Coupon {
  if (!coupon || !coupon.active) throw new CouponError("Code inconnu ou désactivé");
  if (coupon.startsAt && now < coupon.startsAt) {
    throw new CouponError("Ce code n'est pas encore actif");
  }
  if (coupon.endsAt && now > coupon.endsAt) {
    throw new CouponError("Ce code a expiré");
  }
  if (subtotalCents < coupon.minSubtotalCents) {
    throw new CouponError(
      `Panier minimum ${centsToEur(coupon.minSubtotalCents).toFixed(2)} € pour ce code`,
    );
  }
  return coupon;
}

export async function checkCoupon(codeRaw: string, subtotalEur: number): Promise<CouponCheck> {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return { valid: false, reason: "Code vide" };
  const now = new Date();
  try {
    const coupon = validateCoupon(
      await db.coupon.findUnique({ where: { code } }),
      eurToCents(subtotalEur),
      now,
    );
    const reserved = await db.couponReservation.count({
      where: { couponId: coupon.id, status: "reserved", expiresAt: { gt: now } },
    });
    if (coupon.maxUses !== null && coupon.usedCount + reserved >= coupon.maxUses) {
      throw new CouponError("Ce code a atteint sa limite d'utilisation");
    }
    return {
      valid: true,
      code,
      discountEur: centsToEur(couponDiscountCents(coupon, eurToCents(subtotalEur))),
      label: describeCoupon(coupon),
    };
  } catch (error) {
    return {
      valid: false,
      reason: error instanceof CouponError ? error.message : "Code promotionnel invalide",
    };
  }
}

export async function reserveCoupon(
  tx: Prisma.TransactionClient,
  input: { codeRaw: string; subtotalCents: number; orderId: string; now?: Date },
): Promise<{ code: string; discountCents: number }> {
  const now = input.now ?? new Date();
  const code = input.codeRaw.trim().toUpperCase();
  if (!code) throw new CouponError("Code vide");

  const coupon = validateCoupon(
    await tx.coupon.findUnique({ where: { code } }),
    input.subtotalCents,
    now,
  );

  await tx.couponReservation.updateMany({
    where: { couponId: coupon.id, status: "reserved", expiresAt: { lte: now } },
    data: { status: "released" },
  });
  const reserved = await tx.couponReservation.count({
    where: { couponId: coupon.id, status: "reserved", expiresAt: { gt: now } },
  });
  if (coupon.maxUses !== null && coupon.usedCount + reserved >= coupon.maxUses) {
    throw new CouponError("Ce code a atteint sa limite d'utilisation");
  }

  const discountCents = couponDiscountCents(coupon, input.subtotalCents);
  await tx.couponReservation.create({
    data: {
      couponId: coupon.id,
      orderId: input.orderId,
      expiresAt: new Date(now.getTime() + 30 * 60_000),
    },
  });
  return { code, discountCents };
}

export async function consumeCouponReservation(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<void> {
  const changed = await tx.couponReservation.updateMany({
    where: { orderId, status: "reserved" },
    data: { status: "consumed" },
  });
  if (changed.count !== 1) return;
  const reservation = await tx.couponReservation.findUniqueOrThrow({ where: { orderId } });
  await tx.coupon.update({
    where: { id: reservation.couponId },
    data: { usedCount: { increment: 1 } },
  });
}

export async function releaseCouponReservation(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<void> {
  await tx.couponReservation.updateMany({
    where: { orderId, status: "reserved" },
    data: { status: "released" },
  });
}
