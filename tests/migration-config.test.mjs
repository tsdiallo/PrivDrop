import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(path, "utf8");

test("Prisma uses PostgreSQL with pooled and direct URLs", () => {
  const schema = read("prisma/schema.prisma");

  assert.match(schema, /provider\s*=\s*"postgresql"/);
  assert.match(schema, /url\s*=\s*env\("DATABASE_URL"\)/);
  assert.match(schema, /directUrl\s*=\s*env\("DIRECT_URL"\)/);
  assert.doesNotMatch(schema, /provider\s*=\s*"sqlite"/);
});

test("build and database scripts never mutate schema implicitly", () => {
  const pkg = JSON.parse(read("package.json"));

  assert.equal(pkg.scripts.build, "prisma generate && next build");
  assert.equal(pkg.scripts["db:migrate:deploy"], "prisma migrate deploy");
  assert.equal(pkg.scripts["db:migrate:status"], "prisma migrate status");
  assert.equal(pkg.scripts["db:seed"], "node prisma/seed.mjs");
  assert.doesNotMatch(pkg.scripts.build, /db push|migrate|seed|prepare-deploy/);
});

test("runtime and tracing contain no embedded SQLite fallback", () => {
  const dbSource = read("lib/db.ts");
  const nextConfig = read("next.config.ts");
  const envExample = read(".env.example");

  assert.doesNotMatch(dbSource, /file:|\/tmp|seed\.db|copyFileSync/);
  assert.doesNotMatch(nextConfig, /seed\.db|outputFileTracingIncludes/);
  assert.match(
    nextConfig,
    /turbopack:\s*\{[\s\S]*root:\s*process\.cwd\(\)[\s\S]*\}/,
  );
  assert.match(envExample, /^DATABASE_URL=$/m);
  assert.match(envExample, /^DIRECT_URL=$/m);
  assert.doesNotMatch(envExample, /file:/);
  assert.equal(existsSync("prisma/prepare-deploy.mjs"), false);
});
