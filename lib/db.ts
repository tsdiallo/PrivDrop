// Client Prisma singleton.
//
// En environnement serverless de TEST (Vercel), le système de fichiers est
// éphémère : la base SQLite seedée au build (prisma/seed.db) est copiée vers
// /tmp au premier accès de chaque instance. Les écritures (commandes,
// comptes…) ne survivent donc pas aux redémarrages et ne sont pas partagées
// entre instances — c'est assumé pour une préproduction de démonstration.
// Pour la production : brancher un Postgres (Neon/Supabase) via DATABASE_URL
// et changer le provider du schéma.

import { copyFileSync, existsSync } from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

function resolveDatabaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.VERCEL) {
    const target = "/tmp/privdrop.db";
    const seed = path.join(process.cwd(), "prisma", "seed.db");
    if (!existsSync(target) && existsSync(seed)) copyFileSync(seed, target);
    return `file:${target}`;
  }
  return `file:${path.join(process.cwd(), "data", "privdrop.db")}`;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({ datasources: { db: { url: resolveDatabaseUrl() } } });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
