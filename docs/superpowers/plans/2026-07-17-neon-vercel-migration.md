# PrivDrop Neon PostgreSQL and Vercel Preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace PrivDrop's temporary SQLite deployment with versioned PostgreSQL migrations, a safe seed, isolated Neon environments, and a validated Vercel Preview.

**Architecture:** Prisma uses pooled `DATABASE_URL` traffic and direct `DIRECT_URL` migration traffic. SQLite history is retained only as documentation, while one audited PostgreSQL baseline becomes the active migration history. Builds generate the client and compile without mutating data; preview migration, seed, integration tests, and Vercel deployment are explicit gated operations.

**Tech Stack:** Next.js 16.2.10, React 19.2.4, Prisma 6.19.3, Neon PostgreSQL, Vercel, Node.js built-in test runner.

## Global Constraints

- Work only on `feat/neon-vercel-deployment`, based on `10e9725851677b22acdea34d95b91c3fbe489ce9`.
- Never commit `DATABASE_URL`, `DIRECT_URL`, Neon credentials, Vercel/GitHub tokens, or `.env.local` files.
- Never run `prisma db push`, `prisma migrate reset`, a production seed, a production migration, or a production deployment.
- Stop on unexpected destructive SQL or evidence of existing PrivDrop data.
- Preview must use Neon branch `br-purple-snow-aqkge636`; production settings must use `br-late-boat-aq3fmv35`.
- Do not merge or delete the divergent remote branch `deploy/vercel-neon`.

---

### Task 1: Install dependencies and add failing migration safety tests

**Files:**
- Create: `tests/migration-config.test.mjs`
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Consumes: the current repository files.
- Produces: `npm test`, which runs Node's built-in test runner.

- [ ] **Step 1: Install the locked dependency graph and inspect Prisma 6.19.3 commands**

Run:

```powershell
npm ci
npx prisma --version
npx prisma migrate --help
npx prisma migrate diff --help
```

Expected: Prisma CLI and client both report `6.19.3`; help includes `migrate deploy`, `migrate status`, `migrate diff`, `--from-empty`, `--to-schema-datamodel`, `--script`, and `--output`.

- [ ] **Step 2: Add the test script**

Set the following scripts in `package.json` while preserving `dev` and `start`:

```json
{
  "test": "node --test tests/migration-config.test.mjs",
  "test:integration": "node --test tests/database.integration.test.mjs"
}
```

- [ ] **Step 3: Write the failing configuration test**

Create `tests/migration-config.test.mjs` with tests that read repository files and assert:

```js
assert.match(schema, /provider\s*=\s*"postgresql"/);
assert.match(schema, /directUrl\s*=\s*env\("DIRECT_URL"\)/);
assert.equal(pkg.scripts.build, "prisma generate && next build");
assert.equal(pkg.scripts["db:migrate:deploy"], "prisma migrate deploy");
assert.equal(pkg.scripts["db:migrate:status"], "prisma migrate status");
assert.equal(pkg.scripts["db:seed"], "node prisma/seed.mjs");
assert.doesNotMatch(dbSource, /file:|\/tmp|seed\.db|copyFileSync/);
assert.doesNotMatch(nextConfig, /seed\.db|outputFileTracingIncludes/);
assert.equal(existsSync("prisma/prepare-deploy.mjs"), false);
```

- [ ] **Step 4: Verify RED**

Run: `npm test`

Expected: FAIL because the datasource is SQLite, build runs `prepare-deploy`, and SQLite runtime code still exists.

### Task 2: Replace SQLite runtime configuration

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `lib/db.ts`
- Modify: `next.config.ts`
- Modify: `.env.example`
- Modify: `.gitignore`
- Modify: `package.json`
- Delete: `prisma/prepare-deploy.mjs`

**Interfaces:**
- Consumes: `DATABASE_URL` and `DIRECT_URL` server-only environment variables.
- Produces: `db: PrismaClient`, build and migration scripts, and a secret-free environment template.

- [ ] **Step 1: Change the Prisma datasource**

Use exactly:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

Keep the existing generator binary targets and all business models unchanged.

- [ ] **Step 2: Replace `lib/db.ts` with the standard singleton**

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
```

- [ ] **Step 3: Remove SQLite build behavior**

Delete `prisma/prepare-deploy.mjs`; reduce `next.config.ts` to an empty typed config; remove the obsolete `prisma/seed.db` comment/rule from `.gitignore`; document empty `DATABASE_URL` and `DIRECT_URL` PostgreSQL variables in `.env.example`.

- [ ] **Step 4: Set safe npm scripts**

```json
{
  "build": "prisma generate && next build",
  "db:migrate:deploy": "prisma migrate deploy",
  "db:migrate:status": "prisma migrate status",
  "db:seed": "node prisma/seed.mjs"
}
```

- [ ] **Step 5: Verify GREEN for configuration**

Run: `npm test`

Expected: configuration tests PASS.

### Task 3: Archive SQLite migrations and generate the PostgreSQL baseline

**Files:**
- Move: `prisma/migrations/**` to `docs/archive/sqlite-prisma-migrations/**`
- Create: `docs/archive/sqlite-prisma-migrations/README.md`
- Create: `prisma/migrations/migration_lock.toml`
- Create: `prisma/migrations/20260717000000_postgresql_init/migration.sql`

**Interfaces:**
- Consumes: the final PostgreSQL Prisma schema.
- Produces: a single reproducible PostgreSQL baseline used by `prisma migrate deploy`.

- [ ] **Step 1: Archive the SQLite history mechanically**

Run `git mv prisma/migrations docs/archive/sqlite-prisma-migrations`, then add a README stating that these migrations are SQLite-only, retained for audit, and must never be replayed against PostgreSQL.

- [ ] **Step 2: Create the PostgreSQL migration lock**

Create `prisma/migrations/migration_lock.toml` containing:

```toml
# Please do not edit this file manually
# It should be added in your version-control system (e.g., Git)
provider = "postgresql"
```

- [ ] **Step 3: Generate the baseline without connecting to a database**

Set syntactically valid, non-secret placeholder URLs only for schema loading, then run the Prisma 6.19.3 syntax confirmed in Task 1:

```powershell
$env:DATABASE_URL='postgresql://placeholder:placeholder@localhost:5432/placeholder'
$env:DIRECT_URL=$env:DATABASE_URL
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script --output prisma/migrations/20260717000000_postgresql_init/migration.sql
```

- [ ] **Step 4: Audit generated SQL**

Run searches for `DROP DATABASE`, `DROP SCHEMA`, `DROP TABLE`, `TRUNCATE`, `DELETE FROM`, `PRAGMA`, and `file:`. Expected: zero matches. Manually verify 19 model tables, quoted `User`, `Order`, `Session`, all foreign keys/cascades, six unique single-column indexes, two compound unique constraints, and the `WishlistItem` composite primary key.

- [ ] **Step 5: Validate formatting and schema**

Run:

```powershell
npx prisma format --check
npx prisma validate
npx prisma generate
npm test
```

Expected: all commands exit 0.

### Task 4: Make the seed non-destructive and testable

**Files:**
- Create: `prisma/seed-lib.mjs`
- Modify: `prisma/seed.mjs`
- Create: `tests/seed-safety.test.mjs`

**Interfaces:**
- Produces: `seedCatalog(db, { includeDemoRatings })` and pure `missingVariantTitles(existingTitles, desiredTitles)`.
- Consumes: `PRIVDROP_SEED_MODE=preview-demo` to opt into demonstration ratings; default mode creates ratings as zero.

- [ ] **Step 1: Write failing seed safety unit tests**

Tests import `missingVariantTitles` and assert duplicate desired titles collapse, existing titles are preserved, and only missing titles are returned. Tests also inspect `prisma/seed.mjs` to reject `deleteMany`, `updateMany`, and the legacy `--reset-ratings` flag.

- [ ] **Step 2: Verify RED**

Run: `npm test`

Expected: FAIL because `prisma/seed-lib.mjs` does not exist and the current seed deletes variants/updates ratings.

- [ ] **Step 3: Implement safe seed behavior**

Move catalogue constants and seed logic into `seed-lib.mjs`. Categories and products use `upsert` with `update: {}`. Product create data uses zero ratings unless `includeDemoRatings` is true. Query existing variants and create only missing titles; never delete or recreate variants. `seed.mjs` constructs PrismaClient, calls `seedCatalog`, logs the selected mode, disconnects, and contains no reset path.

- [ ] **Step 4: Verify GREEN**

Update the default script to include both offline files:

```json
{
  "test": "node --test tests/migration-config.test.mjs tests/seed-safety.test.mjs"
}
```

Run: `npm test`

Expected: all unit/configuration tests PASS.

### Task 5: Add preview-only integration coverage

**Files:**
- Create: `tests/database.integration.test.mjs`

**Interfaces:**
- Consumes: preview `DATABASE_URL`, `DIRECT_URL`, and `PRIVDROP_TEST_TARGET=neon-preview`.
- Produces: evidence for connectivity, product reads, order creation/cleanup, and seed idempotence.

- [ ] **Step 1: Add an explicit safety guard**

The test exits before constructing PrismaClient unless `PRIVDROP_TEST_TARGET === "neon-preview"`. It uses references prefixed `TEST-NEON-PREVIEW-` and deletes only the order with the exact generated reference.

- [ ] **Step 2: Implement four integration tests**

1. `db.$queryRaw\`SELECT 1 AS value\`` returns one row.
2. `db.product.findMany({ take: 1 })` returns at least one seeded product.
3. `db.order.create` creates a marked demo order and `delete` removes exactly that order.
4. Running `node prisma/seed.mjs` twice keeps category/product/variant counts and IDs unchanged.

- [ ] **Step 3: Keep integration tests out of the default offline suite**

`npm test` runs configuration/unit tests only. `npm run test:integration` is an explicit preview database operation.

### Task 6: Remove temporary transfer workflow and verify locally

**Files:**
- Delete: `.github/workflows/vercel-private-bundle.yml`
- Delete: `.vercel-deploy-trigger-main`

**Interfaces:**
- Produces: a normal Git-backed Vercel deployment source with no bundle handoff.

- [ ] **Step 1: Delete obsolete workflow files**

Do not modify or delete the remote `deploy/vercel-neon` branch.

- [ ] **Step 2: Search for forbidden remnants and secrets**

Run repository-wide searches excluding `.git`, `node_modules`, and `.next`. Expected: no runtime/build `sqlite`, `file:`, `seed.db`, `/tmp/privdrop.db`, `prepare-deploy`, `db push`, `migrate reset`, or committed connection URL/token values. Archived SQLite SQL is the only permitted SQLite match.

- [ ] **Step 3: Run complete local verification**

Run fresh commands:

```powershell
npm ci
npm test
npm run lint
npx tsc --noEmit
npm run build
```

Use preview credentials only if the Next.js build actually evaluates database-backed routes; never substitute production credentials.

- [ ] **Step 4: Commit reviewed local changes atomically**

Commit migration/runtime configuration separately from seed/tests and workflow cleanup after each relevant verification command succeeds.

### Task 7: Configure and validate Neon preview

**Files:**
- No committed secret files.

**Interfaces:**
- Consumes: Neon preview pooled/direct connection strings through process memory or ignored local environment.
- Produces: migrated and seeded schema only on `br-purple-snow-aqkge636`.

- [ ] **Step 1: Reconfirm preview is safe**

Describe both Neon branches and query preview `public` tables. Stop if PrivDrop tables or unexpected business data already exist and require review before migration.

- [ ] **Step 2: Apply the audited migration to preview only**

Run `npm run db:migrate:deploy` with preview pooled/direct URLs. Then run `npm run db:migrate:status` and verify the single PostgreSQL migration is applied.

- [ ] **Step 3: Seed preview safely**

Run `npm run db:seed` in default zero-rating mode, then run it a second time. Do not enable `PRIVDROP_SEED_MODE=preview-demo` without a separate explicit decision.

- [ ] **Step 4: Validate schema and data**

List `public` tables, count `Category` and `Product`, run `npm run test:integration`, and verify cleanup removed the marked test order.

### Task 8: Configure Vercel environment isolation

**Files:**
- Local ignored `.vercel/project.json` may be created by linking; it remains ignored.

**Interfaces:**
- Production variables receive Neon `main`; Preview variables receive Neon `preview`.

- [ ] **Step 1: Restore Vercel access and link deterministically**

Use project `prj_MuO1ymqMAXeV59Rm8itHx0gc7cub` and team `team_NmALBU1SH3ZlsbpX9l5dG6aR`. Verify the selected project is `privdrop` before mutations.

- [ ] **Step 2: Preserve and scope existing variables**

List variable names/targets without values. Update only `DATABASE_URL` and `DIRECT_URL`; preserve all other variables. Supply values through write-only process pipes or connector secret fields, never command text or committed files.

- [ ] **Step 3: Verify redacted isolation**

Confirm Production pooled/direct endpoint IDs belong to Neon `main` and Preview pooled/direct endpoint IDs belong to Neon `preview`. Report only branch IDs and redacted endpoint IDs/hosts.

### Task 9: Deploy and functionally validate Vercel Preview

**Files:**
- No production configuration changes.

**Interfaces:**
- Consumes: pushed feature branch and Preview environment variables.
- Produces: a Vercel Preview URL and QA evidence.

- [ ] **Step 1: Push the feature branch and deploy Preview**

Push `feat/neon-vercel-deployment`; create a Preview deployment only. Never pass `--prod` and never promote.

- [ ] **Step 2: Inspect build status and logs**

Require deployment status `READY`; inspect build logs and runtime errors for missing environment variables, Prisma failures, database access errors, and HTTP 500 responses.

- [ ] **Step 3: Run browser validation**

Validate home, catalogue, product, registration, login, cart, test checkout/order, administration, and the resulting Neon preview writes. Clean up only explicitly marked QA records when the application supports safe deletion.

- [ ] **Step 4: Confirm database isolation**

Recheck preview counts/test markers and confirm Neon `main` remains without PrivDrop migrations or QA writes.

### Task 10: Final verification and Pull Request proposal

**Files:**
- No additional implementation files unless verification reveals a tested defect.

**Interfaces:**
- Produces: final factual report and draft PR proposal; no merge or production promotion.

- [ ] **Step 1: Run fresh final commands**

Run `npm ci`, `npm test`, integration tests against preview, lint, TypeScript, build, migration status, secret scan, and `git diff --check`. Record exit codes and test counts.

- [ ] **Step 2: Review commit history and branch diff**

Confirm commits are atomic, `main` is unchanged, no secrets are tracked, and the diff contains no temporary bundle files.

- [ ] **Step 3: Prepare the PR**

Propose a PR from `feat/neon-vercel-deployment` to `main` summarizing migration strategy, preview evidence, deployment URL, risks, and the separately gated production migration procedure. Do not merge it.
