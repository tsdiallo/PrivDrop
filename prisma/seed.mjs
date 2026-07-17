const mode = process.env.SEED_MODE ?? process.argv[2];

if (mode === "preview") {
  await import("./seed/preview.mjs");
} else if (mode === "production") {
  await import("./seed/production.mjs");
} else {
  throw new Error(
    "Mode de seed obligatoire : SEED_MODE=preview ou SEED_MODE=production. Utilise npm run db:seed:preview ou npm run db:seed:production.",
  );
}
