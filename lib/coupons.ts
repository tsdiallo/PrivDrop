// Coupons de réduction : validation côté serveur uniquement (le client ne
// fait qu'afficher le résultat). La remise s'applique au sous-total, jamais
// aux frais de port.

import type { Coupon } from "@prisma/client";
import { db } from "./db";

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
    : `-${coupon.value.toFixed(2)} €`;
}

export async function checkCoupon(codeRaw: string, subtotalEur: number): Promise<CouponCheck> {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return { valid: false, reason: "Code vide" };

  const coupon = await db.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.active) {
    return { valid: false, reason: "Code inconnu ou désactivé" };
  }
  const now = Date.now();
  if (coupon.startsAt && now < coupon.startsAt.getTime()) {
    return { valid: false, reason: "Ce code n'est pas encore actif" };
  }
  if (coupon.endsAt && now > coupon.endsAt.getTime()) {
    return { valid: false, reason: "Ce code a expiré" };
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, reason: "Ce code a atteint sa limite d'utilisation" };
  }
  if (subtotalEur < coupon.minSubtotalEur) {
    return {
      valid: false,
      reason: `Panier minimum ${coupon.minSubtotalEur.toFixed(2)} € pour ce code`,
    };
  }

  const raw =
    coupon.type === "percent" ? (subtotalEur * coupon.value) / 100 : coupon.value;
  const discountEur = Math.min(Math.round(raw * 100) / 100, subtotalEur);
  return { valid: true, code, discountEur, label: describeCoupon(coupon) };
}

/** Consomme une utilisation (appelé à la création de commande). */
export async function consumeCoupon(code: string): Promise<void> {
  await db.coupon.updateMany({
    where: { code },
    data: { usedCount: { increment: 1 } },
  });
}
