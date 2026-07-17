import { PrismaClient } from "@prisma/client";
import { seedCatalog } from "./seed-lib.mjs";

const db = new PrismaClient();
const demoRequested = process.env.PRIVDROP_SEED_MODE === "preview-demo";

if (demoRequested && process.env.PRIVDROP_SEED_TARGET !== "preview") {
  throw new Error(
    "Les notes de démonstration exigent PRIVDROP_SEED_TARGET=preview.",
  );
}

seedCatalog(db, { includeDemoRatings: demoRequested })
  .then((result) => {
    const mode = result.demoRatings ? "preview-demo" : "catalogue sûr";
    console.log(
      `Seed OK (${mode}) : ${result.categories} catégories, ${result.products} produits.`,
    );
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
