import { PrismaClient } from "@prisma/client";
import { seedCatalog } from "./catalog.mjs";
import {
  hashPassword,
  resetPreviewDatabase,
  statusDates,
  xofFromEurCents,
} from "./helpers.mjs";

const db = new PrismaClient();
const password = process.env.SEED_TEST_PASSWORD;
if (!password) throw new Error("SEED_TEST_PASSWORD est obligatoire pour le seed Preview");

const cities = ["Paris", "Lyon", "Marseille", "Dakar", "Bordeaux", "Lille", "Nantes", "Toulouse"];
const countries = ["France", "France", "France", "Sénégal"];
const statuses = ["pending", "paid", "shipped", "delivered", "cancelled"];

function couponDiscount(coupon, subtotalCents) {
  if (!coupon) return 0;
  const raw = coupon.type === "percent"
    ? Math.round((subtotalCents * coupon.value) / 100)
    : coupon.value;
  return Math.min(raw, subtotalCents);
}

async function main() {
  await resetPreviewDatabase(db);
  const products = await seedCatalog(db);
  if (products.length !== 100) throw new Error(`Catalogue incomplet : ${products.length}`);

  const suppliers = [];
  for (const data of [
    { name: "Sakura Supply", type: "cj", website: "https://example.test/sakura", leadTimeDays: 12, reliability: 5 },
    { name: "Shōnen Source", type: "aliexpress", website: "https://example.test/shonen", leadTimeDays: 16, reliability: 4 },
    { name: "Kitsune Logistics", type: "zendrop", website: "https://example.test/kitsune", leadTimeDays: 8, reliability: 4 },
  ]) {
    suppliers.push(await db.supplier.create({ data: { ...data, contact: "test@privdrop.local" } }));
  }
  for (let index = 0; index < products.length; index += 1) {
    const product = products[index];
    const supplier = suppliers[index % suppliers.length];
    await db.supplierProductLink.create({
      data: {
        productId: product.id,
        supplierId: supplier.id,
        url: `${supplier.website}/products/${product.slug}`,
        supplierSku: `SUP-${String(index + 1).padStart(4, "0")}`,
        costCents: Math.max(500, Math.round(product.priceCents * 0.42)),
        shippingCostCents: 350 + (index % 5) * 100,
        leadTimeDays: supplier.leadTimeDays,
        isPrimary: true,
      },
    });
  }

  const passwordHash = hashPassword(password);
  const users = [];
  for (let index = 0; index < 50; index += 1) {
    const number = index + 1;
    const city = cities[index % cities.length];
    const country = countries[index % countries.length];
    const user = await db.user.create({
      data: {
        email: `client${String(number).padStart(2, "0")}@privdrop.test`,
        passwordHash,
        name: `Client Test ${String(number).padStart(2, "0")}`,
        addresses: {
          create: {
            label: "Domicile",
            name: `Client Test ${String(number).padStart(2, "0")}`,
            address: `${10 + number} avenue du Manga`,
            city,
            country,
            phone: country === "Sénégal" ? `+22177000${String(number).padStart(4, "0")}` : `+3360000${String(number).padStart(4, "0")}`,
            isDefault: true,
          },
        },
      },
    });
    users.push(user);
    await db.wishlistItem.createMany({
      data: [products[index % products.length], products[(index + 17) % products.length]].map((product) => ({
        userId: user.id,
        productId: product.id,
      })),
    });
  }

  const couponDefinitions = [
    { code: "WELCOME10", type: "percent", value: 10, minSubtotalCents: 2000, maxUses: 100, active: true },
    { code: "SHONEN5", type: "fixed", value: 500, minSubtotalCents: 3500, maxUses: 100, active: true },
    { code: "VIP20", type: "percent", value: 20, minSubtotalCents: 10000, maxUses: 20, active: true },
    { code: "LIMITED", type: "fixed", value: 1200, minSubtotalCents: 8000, maxUses: 2, active: true },
    { code: "EXHAUSTED", type: "fixed", value: 700, minSubtotalCents: 3000, maxUses: 5, usedCount: 5, active: true },
    { code: "EXPIRED", type: "percent", value: 15, endsAt: new Date("2026-01-01T00:00:00Z"), active: true },
    { code: "FUTURE", type: "percent", value: 12, startsAt: new Date("2027-01-01T00:00:00Z"), active: true },
    { code: "DISABLED", type: "fixed", value: 1000, active: false },
  ];
  for (const coupon of couponDefinitions) await db.coupon.create({ data: coupon });
  const usableCoupons = await db.coupon.findMany({ where: { code: { in: ["WELCOME10", "SHONEN5"] } } });

  const deliveredOrders = [];
  for (let index = 0; index < 200; index += 1) {
    const user = users[index % users.length];
    const product = products[index % products.length];
    const variant = product.variants[index % Math.max(1, product.variants.length)] ?? null;
    const secondProduct = products[(index + 23) % products.length];
    const status = statuses[index % statuses.length];
    const createdAt = new Date(Date.UTC(2026, 0, 1 + index));
    const dates = statusDates(status, createdAt);
    const qty = 1 + (index % 3);
    const firstPrice = variant?.priceCents ?? product.priceCents;
    const subtotalCents = firstPrice * qty + secondProduct.priceCents;
    const shippingCents = subtotalCents >= 7500 ? 0 : 590;
    const coupon = index % 8 === 0 ? usableCoupons[(index / 8) % usableCoupons.length] : null;
    const discountCents = couponDiscount(coupon, subtotalCents);
    const totalCents = subtotalCents - discountCents + shippingCents;
    const method = index % 2 === 0 ? "card" : "momo";
    const paymentProvider = method === "card" ? "stripe" : "cinetpay";
    const paymentStatus = status === "pending" ? "pending" : status === "cancelled" ? "cancelled" : "paid";
    const address = await db.address.findFirstOrThrow({ where: { userId: user.id, isDefault: true } });
    const reference = `PD-TEST-${String(index + 1).padStart(5, "0")}`;

    const order = await db.order.create({
      data: {
        reference,
        createdAt,
        status,
        userId: user.id,
        method,
        custName: user.name,
        custEmail: user.email,
        custAddress: address.address,
        custCity: address.city,
        custCountry: address.country,
        custPhone: address.phone,
        subtotalCents,
        shippingCents,
        discountCents,
        totalCents,
        couponCode: coupon?.code ?? null,
        tracking: ["shipped", "delivered"].includes(status) ? `TRK${String(index + 1).padStart(10, "0")}` : null,
        ...dates,
        items: {
          create: [
            {
              productId: product.id,
              variantId: variant?.id ?? null,
              title: product.title,
              variantTitle: variant?.title ?? null,
              qty,
              priceCents: firstPrice,
            },
            {
              productId: secondProduct.id,
              variantId: null,
              title: secondProduct.title,
              qty: 1,
              priceCents: secondProduct.priceCents,
            },
          ],
        },
      },
    });
    await db.payment.create({
      data: {
        orderId: order.id,
        provider: paymentProvider,
        status: paymentStatus,
        providerSessionId: `${paymentProvider}_session_${reference}`,
        providerTransactionId: paymentStatus === "paid" ? `${paymentProvider}_transaction_${reference}` : null,
        amount: method === "card" ? totalCents : xofFromEurCents(totalCents),
        currency: method === "card" ? "EUR" : "XOF",
        checkoutUrl: paymentStatus === "pending" ? `https://payments.example.test/${reference}` : null,
      },
    });
    if (coupon) {
      const reservationStatus = status === "pending" ? "reserved" : paymentStatus === "paid" ? "consumed" : "released";
      await db.couponReservation.create({
        data: {
          couponId: coupon.id,
          orderId: order.id,
          status: reservationStatus,
          expiresAt: new Date(createdAt.getTime() + 30 * 60_000),
        },
      });
    }
    if (paymentStatus === "paid") {
      await db.emailEvent.create({
        data: { orderId: order.id, type: "order_paid", status: "sent", attempts: 1, sentAt: dates.paidAt },
      });
    }
    if (["shipped", "delivered"].includes(status)) {
      await db.emailEvent.create({
        data: { orderId: order.id, type: "order_shipped", status: "sent", attempts: 1, sentAt: dates.shippedAt },
      });
    }
    if (status === "delivered") deliveredOrders.push(order);
  }

  for (const coupon of usableCoupons) {
    const usedCount = await db.couponReservation.count({
      where: { couponId: coupon.id, status: "consumed" },
    });
    await db.coupon.update({ where: { id: coupon.id }, data: { usedCount } });
  }

  const returnStatuses = ["requested", "approved", "refused", "refunded"];
  for (let index = 0; index < 20; index += 1) {
    const status = returnStatuses[index % returnStatuses.length];
    await db.returnRequest.create({
      data: {
        orderId: deliveredOrders[index].id,
        reason: `Demande de retour de test cohérente numéro ${index + 1}.`,
        status,
        activeSlot: ["requested", "approved"].includes(status) ? 1 : null,
        adminNotes: status === "refused" ? "Article hors conditions de retour." : "",
      },
    });
  }

  for (let index = 0; index < 50; index += 1) {
    await db.review.create({
      data: {
        productId: products[index].id,
        userId: users[index].id,
        userName: users[index].name,
        stars: 4 + (index % 2),
        text: `Avis de préproduction cohérent pour le produit ${index + 1}.`,
        verified: true,
      },
    });
  }

  for (const admin of [
    { email: "owner@privdrop.test", name: "Owner Preview", role: "owner" },
    { email: "manager@privdrop.test", name: "Manager Preview", role: "manager" },
    { email: "support@privdrop.test", name: "Support Preview", role: "support" },
  ]) {
    await db.adminUser.create({ data: { ...admin, passwordHash } });
  }
  for (let index = 0; index < 40; index += 1) {
    await db.auditLog.create({
      data: {
        actor: index % 2 === 0 ? "owner@privdrop.test" : "manager@privdrop.test",
        action: index % 3 === 0 ? "create" : "update",
        entity: index % 2 === 0 ? "product" : "order",
        entityId: `preview-${index + 1}`,
        summary: `Événement d’audit de préproduction ${index + 1}`,
      },
    });
  }
  await db.setting.createMany({
    data: [
      { key: "STRIPE_PUBLISHABLE_KEY", value: "pk_test_preview_placeholder" },
      { key: "CINETPAY_SITE_ID", value: "preview-site" },
      { key: "EMAIL_FROM", value: "PrivDrop Preview <preview@privdrop.test>" },
    ],
  });

  const counts = {
    categories: await db.category.count(),
    products: await db.product.count(),
    users: await db.user.count(),
    orders: await db.order.count(),
    returns: await db.returnRequest.count(),
  };
  if (counts.categories !== 10 || counts.products !== 100 || counts.users !== 50 || counts.orders !== 200 || counts.returns !== 20) {
    throw new Error(`Cardinalités de seed invalides : ${JSON.stringify(counts)}`);
  }
  console.log("Seed Preview terminé", counts);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
