import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("seed exposes deterministic missing variant selection", async () => {
  assert.equal(existsSync("prisma/seed-lib.mjs"), true);
  const { missingVariantTitles } = await import("../prisma/seed-lib.mjs");

  assert.deepEqual(
    missingVariantTitles(["S", "M"], ["S", "M", "L", "L"]),
    ["L"],
  );
  assert.deepEqual(missingVariantTitles([], ["XL", "XL"]), ["XL"]);
});

test("safe catalogue seed preserves records and creates only missing data", async () => {
  const { seedCatalog } = await import("../prisma/seed-lib.mjs");
  assert.equal(typeof seedCatalog, "function");

  const calls = { categories: [], products: [], variants: [] };
  const categoryRows = ["figurines", "vetements", "katanas", "accessoires"].map(
    (slug) => ({ id: `category-${slug}`, slug }),
  );
  const db = {
    category: {
      upsert: async (args) => calls.categories.push(args),
      findMany: async () => categoryRows,
    },
    product: {
      upsert: async (args) => {
        calls.products.push(args);
        return { id: `product-${args.where.slug}` };
      },
    },
    productVariant: {
      findMany: async ({ where }) =>
        where.productId === "product-hoodie-ronin-noir" ? [{ title: "S" }] : [],
      createMany: async (args) => calls.variants.push(args),
    },
  };

  const result = await seedCatalog(db);

  assert.deepEqual(result, { categories: 4, products: 16, demoRatings: false });
  assert.equal(calls.categories.length, 4);
  assert.ok(calls.categories.every(({ update }) => Object.keys(update).length === 0));
  assert.equal(calls.products.length, 16);
  assert.ok(calls.products.every(({ update }) => Object.keys(update).length === 0));
  assert.ok(
    calls.products.every(
      ({ create }) => create.ratingAvg === 0 && create.ratingCount === 0,
    ),
  );

  const hoodieVariants = calls.variants
    .flatMap(({ data }) => data)
    .filter(({ productId }) => productId === "product-hoodie-ronin-noir")
    .map(({ title }) => title);
  assert.deepEqual(hoodieVariants, ["M", "L", "XL"]);
});

test("seed entrypoint contains no destructive catalogue reset", () => {
  const source = readFileSync("prisma/seed.mjs", "utf8");

  assert.doesNotMatch(source, /deleteMany|updateMany|--reset-ratings/);
});
