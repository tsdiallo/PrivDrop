import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Déploiement de test serverless : la base SQLite seedée (prisma/seed.db,
  // générée au build) doit être embarquée dans les fonctions pour être
  // copiée vers /tmp au démarrage (voir lib/db.ts).
  outputFileTracingIncludes: {
    "/**": ["./prisma/seed.db"],
  },
};

export default nextConfig;
