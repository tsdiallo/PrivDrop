import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { PrismaClient } from "@prisma/client";

if (process.env.PRIVDROP_TEST_TARGET !== "neon-preview") {
  throw new Error(
    "Integration tests require PRIVDROP_TEST_TARGET=neon-preview.",
  );
}

const db = new PrismaClient();

function runSeed() {
  execFileSync(process.execPath, ["prisma/seed.mjs"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PRIVDROP_SEED_MODE: "safe",
      PRIVDROP_SEED_TARGET: "preview",
    },
    stdio: "pipe",
  });
}

async function catalogueSnapshot() {
  const [categories, products, variants] = await Promise.all([
    db.category.findMany({ select: { id: true, slug: true }, orderBy: { slug: "asc" } }),
    db.product.findMany({ select: { id: true, slug: true }, orderBy: { slug: "asc" } }),
    db.productVariant.findMany({
      select: { id: true, productId: true, title: true },
      orderBy: [{ productId: "asc" }, { title: "asc" }],
    }),
  ]);

  return { categories, products, variants };
}

test.after(async () => {
  await db.$disconnect();
});

test("connects to PostgreSQL through Prisma", async () => {
  const rows = await db.$queryRaw`SELECT 1 AS value`;
  assert.equal(rows.length, 1);
});

test("reads at least one seeded product", async () => {
  const products = await db.product.findMany({ take: 1 });
  assert.equal(products.length, 1);
});

test("creates and removes one explicitly marked test order", async () => {
  const product = await db.product.findFirstOrThrow({ orderBy: { slug: "asc" } });
  const reference = `TEST-NEON-PREVIEW-${crypto.randomUUID()}`;

  try {
    const order = await db.order.create({
      data: {
        reference,
        demo: true,
        method: "card",
        custName: "PrivDrop Preview Test",
        custEmail: "preview-test@invalid.example",
        custAddress: "1 Preview Lane",
        custCity: "Paris",
        custCountry: "FR",
        custPhone: "+33000000000",
        subtotalEur: product.priceEur,
        shippingEur: 0,
        totalEur: product.priceEur,
        items: {
          create: {
            productId: product.id,
            title: product.title,
            qty: 1,
            priceEur: product.priceEur,
          },
        },
      },
      include: { items: true },
    });

    assert.equal(order.reference, reference);
    assert.equal(order.items.length, 1);
  } finally {
    await db.order.deleteMany({ where: { reference } });
  }

  assert.equal(await db.order.count({ where: { reference } }), 0);
});

test("running the seed twice preserves catalogue IDs and counts", async () => {
  runSeed();
  const first = await catalogueSnapshot();
  runSeed();
  const second = await catalogueSnapshot();

  assert.deepEqual(second, first);
});
