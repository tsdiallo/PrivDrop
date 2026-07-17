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
  const categoryRows = [
    "high-tech",
    "electromenager",
    "maison-cuisine",
    "mode-beaute",
    "sport-loisirs",
    "auto-moto",
    "bricolage-jardin",
    "jeux-video",
    "jouets-puericulture",
    "livres-papeterie",
    "epicerie-boissons",
    "animalerie",
    "bagagerie-voyage",
    "sante-hygiene",
  ].map(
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
        where.productId === "product-sweat-capuche-essentiel" ? [{ title: "S" }] : [],
      createMany: async (args) => calls.variants.push(args),
    },
  };

  const result = await seedCatalog(db);

  assert.deepEqual(result, { categories: 14, products: 16, demoRatings: false });
  assert.equal(calls.categories.length, 14);
  assert.ok(calls.categories.every(({ update }) => Object.keys(update).length === 0));
  assert.equal(calls.products.length, 16);
  assert.ok(calls.products.every(({ update }) => Object.keys(update).length === 0));
  assert.ok(
    calls.products.every(
      ({ create }) => create.ratingAvg === 0 && create.ratingCount === 0,
    ),
  );

  const apparelVariants = calls.variants
    .flatMap(({ data }) => data)
    .filter(({ productId }) => productId === "product-sweat-capuche-essentiel")
    .map(({ title }) => title);
  assert.deepEqual(apparelVariants, ["M", "L", "XL"]);
});

test("catalogue seed contains only general marketplace content", () => {
  const source = readFileSync("prisma/seed-lib.mjs", "utf8");

  assert.match(source, /high-tech/);
  assert.match(source, /maison-cuisine/);
  assert.match(source, /bagagerie-voyage/);
  assert.doesNotMatch(
    source,
    /shonen|manga|katana|rōnin|samouraï|kanji|torii|figurine|鬼|侍|刀|戦/i,
  );
});

test("Preview content migration is explicit and non-destructive", () => {
  const path = "prisma/content-migrations/20260717_general_marketplace.sql";
  assert.equal(existsSync(path), true);
  const source = readFileSync(path, "utf8");

  assert.match(source, /PD-MROZIFU5-4TKC/);
  assert.match(source, /sweat-capuche-essentiel/);
  assert.doesNotMatch(source, /DELETE\s+FROM|TRUNCATE|DROP\s+TABLE/i);
});

test("seed entrypoint contains no destructive catalogue reset", () => {
  const source = readFileSync("prisma/seed.mjs", "utf8");

  assert.doesNotMatch(source, /deleteMany|updateMany|--reset-ratings/);
});
