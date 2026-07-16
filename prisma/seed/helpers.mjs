import { randomBytes, scryptSync } from "node:crypto";

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export async function resetPreviewDatabase(db) {
  await db.$transaction([
    db.webhookEvent.deleteMany(),
    db.emailEvent.deleteMany(),
    db.returnRequest.deleteMany(),
    db.couponReservation.deleteMany(),
    db.payment.deleteMany(),
    db.orderItem.deleteMany(),
    db.order.deleteMany(),
    db.rateLimitBucket.deleteMany(),
    db.session.deleteMany(),
    db.adminSession.deleteMany(),
    db.review.deleteMany(),
    db.wishlistItem.deleteMany(),
    db.address.deleteMany(),
    db.user.deleteMany(),
    db.supplierProductLink.deleteMany(),
    db.supplier.deleteMany(),
    db.productImage.deleteMany(),
    db.productVariant.deleteMany(),
    db.product.deleteMany(),
    db.category.deleteMany(),
    db.coupon.deleteMany(),
    db.adminUser.deleteMany(),
    db.auditLog.deleteMany(),
    db.setting.deleteMany(),
  ]);
}

export function xofFromEurCents(value) {
  const raw = (value / 100) * 655.957;
  return Math.max(5, Math.ceil(raw / 5) * 5);
}

export function statusDates(status, createdAt) {
  const day = 86_400_000;
  return {
    paidAt: ["paid", "shipped", "delivered"].includes(status)
      ? new Date(createdAt.getTime() + day)
      : null,
    shippedAt: ["shipped", "delivered"].includes(status)
      ? new Date(createdAt.getTime() + 3 * day)
      : null,
    deliveredAt: status === "delivered" ? new Date(createdAt.getTime() + 15 * day) : null,
    cancelledAt: status === "cancelled" ? new Date(createdAt.getTime() + day) : null,
  };
}
