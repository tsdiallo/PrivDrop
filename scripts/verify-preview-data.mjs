import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const XOF_PER_EUR = 655.957;
const xofFromEurCents = (value) => Math.max(5, Math.ceil(((value / 100) * XOF_PER_EUR) / 5) * 5);

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const counts = {
    categories: await db.category.count(),
    products: await db.product.count(),
    users: await db.user.count(),
    orders: await db.order.count(),
    returns: await db.returnRequest.count(),
    suppliers: await db.supplier.count(),
    links: await db.supplierProductLink.count(),
  };
  invariant(counts.categories === 10, `10 catégories attendues, reçu ${counts.categories}`);
  invariant(counts.products === 100, `100 produits attendus, reçu ${counts.products}`);
  invariant(counts.users === 50, `50 clients attendus, reçu ${counts.users}`);
  invariant(counts.orders === 200, `200 commandes attendues, reçu ${counts.orders}`);
  invariant(counts.returns === 20, `20 retours attendus, reçu ${counts.returns}`);
  invariant(counts.suppliers === 3, `3 fournisseurs attendus, reçu ${counts.suppliers}`);
  invariant(counts.links === 100, `100 liens fournisseurs attendus, reçu ${counts.links}`);

  const statusCounts = await db.order.groupBy({ by: ["status"], _count: true });
  for (const row of statusCounts) {
    invariant(row._count === 40, `40 commandes ${row.status} attendues, reçu ${row._count}`);
  }

  const orders = await db.order.findMany({ include: { payment: true, couponReservation: true } });
  for (const order of orders) {
    invariant(
      order.totalCents === order.subtotalCents - order.discountCents + order.shippingCents,
      `Total incohérent pour ${order.reference}`,
    );
    invariant(order.payment, `Paiement absent pour ${order.reference}`);
    const expectedAmount = order.method === "card" ? order.totalCents : xofFromEurCents(order.totalCents);
    const expectedCurrency = order.method === "card" ? "EUR" : "XOF";
    invariant(order.payment.amount === expectedAmount, `Montant paiement incohérent pour ${order.reference}`);
    invariant(order.payment.currency === expectedCurrency, `Devise incohérente pour ${order.reference}`);
    if (["paid", "shipped", "delivered"].includes(order.status)) {
      invariant(order.paidAt, `paidAt absent pour ${order.reference}`);
      invariant(order.payment.status === "paid", `Paiement non payé pour ${order.reference}`);
    }
    if (["shipped", "delivered"].includes(order.status)) {
      invariant(order.shippedAt, `shippedAt absent pour ${order.reference}`);
      invariant(order.tracking, `Suivi absent pour ${order.reference}`);
    }
    if (order.status === "delivered") invariant(order.deliveredAt, `deliveredAt absent pour ${order.reference}`);
    if (order.status === "cancelled") invariant(order.cancelledAt, `cancelledAt absent pour ${order.reference}`);
    if (order.couponCode) invariant(order.couponReservation, `Réservation coupon absente pour ${order.reference}`);
  }

  const returns = await db.returnRequest.findMany({ include: { order: true } });
  for (const request of returns) {
    invariant(request.order.status === "delivered", `Retour ${request.id} lié à une commande non livrée`);
    invariant(request.order.deliveredAt, `Livraison absente pour le retour ${request.id}`);
    const delay = request.createdAt.getTime() - request.order.deliveredAt.getTime();
    invariant(delay >= 0 && delay <= 30 * 86_400_000, `Retour ${request.id} hors délai de 30 jours`);
    invariant(
      request.activeSlot === (["requested", "approved"].includes(request.status) ? 1 : null),
      `Slot actif incohérent pour ${request.id}`,
    );
  }

  for (const code of ["WELCOME10", "SHONEN5"]) {
    const coupon = await db.coupon.findUniqueOrThrow({ where: { code } });
    const consumed = await db.couponReservation.count({
      where: { couponId: coupon.id, status: "consumed" },
    });
    invariant(coupon.usedCount === consumed, `Compteur coupon incohérent pour ${code}`);
  }

  console.log("Preview data invariants verified", counts);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
