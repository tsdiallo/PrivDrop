import { PrismaClient } from "@prisma/client";
import { seedCatalog } from "./catalog.mjs";
import { hashPassword } from "./helpers.mjs";

const db = new PrismaClient();
const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.INITIAL_ADMIN_PASSWORD;
if (!email || !password) {
  throw new Error("INITIAL_ADMIN_EMAIL et INITIAL_ADMIN_PASSWORD sont obligatoires");
}

async function main() {
  const products = await seedCatalog(db);

  const supplier = await db.supplier.upsert({
    where: { id: "production-primary-supplier" },
    update: {
      name: "Fournisseur principal à configurer",
      type: "autre",
      active: false,
    },
    create: {
      id: "production-primary-supplier",
      name: "Fournisseur principal à configurer",
      type: "autre",
      active: false,
      notes: "Renseigner les informations réelles avant d’activer le sourcing.",
    },
  });

  for (const product of products) {
    await db.supplierProductLink.upsert({
      where: { productId_supplierId: { productId: product.id, supplierId: supplier.id } },
      update: {},
      create: {
        productId: product.id,
        supplierId: supplier.id,
        url: "https://example.invalid/to-configure",
        costCents: 0,
        shippingCostCents: 0,
        isPrimary: true,
        notes: "Lien de sourcing à remplacer avant commercialisation.",
      },
    });
  }

  await db.adminUser.upsert({
    where: { email },
    update: {
      name: "Propriétaire PrivDrop",
      passwordHash: hashPassword(password),
      role: "owner",
      active: true,
    },
    create: {
      email,
      name: "Propriétaire PrivDrop",
      passwordHash: hashPassword(password),
      role: "owner",
      active: true,
    },
  });

  console.log("Seed Production terminé", {
    categories: await db.category.count(),
    products: await db.product.count(),
    clients: await db.user.count(),
    orders: await db.order.count(),
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
