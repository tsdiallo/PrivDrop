# PrivDrop Neon PostgreSQL and Vercel Preview Design

## Objective

Replace PrivDrop's embedded SQLite deployment mechanism with persistent Neon PostgreSQL while keeping production untouched until a separately approved promotion. Vercel Production will ultimately target Neon `main`; Vercel Preview will target Neon `preview`.

## Safety boundaries

- All implementation work occurs on `feat/neon-vercel-deployment`, based on `main` commit `10e9725851677b22acdea34d95b91c3fbe489ce9`.
- No production database migration, seed, deployment, promotion, merge, or destructive operation is part of this change.
- Connection strings, tokens, passwords, `.env.local`, and generated environment files never enter Git.
- Schema changes are never run from `next build`.
- PostgreSQL migrations are applied with `prisma migrate deploy`; `prisma db push` and `prisma migrate reset` are prohibited.
- Any unexpected destructive SQL or evidence of existing PrivDrop data stops execution for explicit review.

## Runtime architecture

`prisma/schema.prisma` uses the PostgreSQL provider with `DATABASE_URL` for pooled application traffic and `DIRECT_URL` for Prisma migration traffic. The generated Prisma client retains Linux-compatible binaries and is instantiated through the standard development singleton in `lib/db.ts`.

The application has no filesystem database fallback. The build performs only `prisma generate` followed by `next build`; it neither migrates nor seeds a database. `prisma/prepare-deploy.mjs`, `prisma/seed.db` tracing, `/tmp` copying, and related comments and scripts are removed.

## Migration strategy

The five SQLite migrations remain available only as an explicitly labelled archive outside Prisma's active `prisma/migrations` directory. They are not edited or replayed against PostgreSQL.

After confirming the exact Prisma 6.19.3 CLI syntax, a new PostgreSQL initial migration is generated from an empty database to the current Prisma schema. Its SQL is reviewed for PostgreSQL types, quoted identifiers, foreign keys, cascades, unique constraints, composite keys, timestamps, defaults, and indexes. The review rejects schema/database drops, unrelated destructive statements, SQLite syntax, or business-model changes.

The initial migration is first applied with `prisma migrate deploy` to Neon branch `preview`. The resulting schema and `_prisma_migrations` history are inspected before any application deployment. Neon `main` remains unchanged; the same versioned migration is only proposed for a later production deployment.

## Seed behavior

The seed owns only the initial demo catalogue records identified by stable category and product slugs. Repeated runs create missing records without deleting variants, customers, orders, reviews, settings, or other operational data, and do not overwrite existing catalogue edits silently.

Missing variants are added by stable product/title identity in seed logic without deleting or recreating existing variants. Demonstration ratings and counters are disabled by default and require an explicit preview-only opt-in. The destructive `--reset-ratings` path is removed from the normal seed workflow.

## Environment isolation

Vercel environment variables are configured without printing their values:

- Production `DATABASE_URL`: pooled endpoint for Neon `main`.
- Production `DIRECT_URL`: direct endpoint for Neon `main`.
- Preview `DATABASE_URL`: pooled endpoint for Neon `preview`.
- Preview `DIRECT_URL`: direct endpoint for Neon `preview`.

Existing unrelated variables are preserved. Connection host/branch metadata is verified in a redacted form so Preview cannot point to Neon `main` and Production cannot point to Neon `preview`.

## Tests and validation

Tests are added before behavior changes. Integration coverage proves Prisma connectivity, product reads, order creation with explicit cleanup, and seed idempotence. Test writes use unique markers and delete only the records they create.

Local verification runs `npm ci`, the complete test suite, `npm run lint`, `npx tsc --noEmit`, and `npm run build`. No TypeScript or ESLint error is hidden through `any`, global exclusions, or ignored build errors.

Neon preview validation applies the migration and seed, inspects tables, counts categories and products, performs a Prisma read, creates a non-critical marked record, and deletes only that marked record.

The Vercel Preview validates the home page, catalogue, product page, account registration and login, cart, test order creation, administration, Neon reads and writes, runtime logs, and absence of HTTP 500 responses. It is never promoted to production in this work.

## Technical workflow cleanup

The application branch removes the private bundle workflow and main deployment trigger because Git-backed Vercel Preview replaces that temporary transfer mechanism. The divergent remote branch `deploy/vercel-neon` and its `.vercel-bundle` history are not merged or deleted.

## Delivery

Changes are grouped into reviewable commits for migration/runtime configuration, safe seed and tests, and deployment/workflow cleanup. The final report records changed files, command results, preview migration and seed evidence, Preview URL and functional checks, isolation proof, remaining risks, and a proposed pull request description. Production promotion remains a separate, explicitly approved action.
