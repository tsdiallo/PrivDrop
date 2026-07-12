// Construit prisma/seed.db au moment du build : migrations + seed du
// catalogue de démonstration. Cette base est embarquée dans le déploiement
// serverless et copiée vers /tmp au démarrage (voir lib/db.ts).

import { execSync } from "child_process";
import { rmSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(dir, "seed.db");
const env = { ...process.env, DATABASE_URL: `file:${dbPath}` };

rmSync(dbPath, { force: true });
execSync("npx prisma migrate deploy", { stdio: "inherit", env });
execSync("node prisma/seed.mjs", { stdio: "inherit", env, cwd: path.join(dir, "..") });
console.log("prisma/seed.db prêt pour le déploiement");
