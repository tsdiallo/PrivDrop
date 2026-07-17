# PrivDrop PostgreSQL Production Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer SQLite par PostgreSQL Neon, corriger les dix risques de la revue, créer une préproduction réaliste et valider PrivDrop sur Vercel Preview avant toute promotion en Production.

**Architecture:** Prisma utilise PostgreSQL avec un projet Neon dédié et deux branches de base, `main` et `preview`. Le domaine commande/paiement devient transactionnel : commande et réservation de coupon avant appel au prestataire, validation stricte des webhooks, transitions contrôlées, dates métier et e-mails idempotents. Les tests Vitest utilisent PostgreSQL et la CI exécute migrations, tests, lint, typecheck et build.

**Tech Stack:** Next.js 16, React 19, TypeScript 5, Prisma 6, PostgreSQL 17/Neon, Vitest, GitHub Actions, Stripe Checkout, CinetPay, Vercel Functions.

## Global Constraints

- Conserver la branche GitHub `agent/code-review-bugfixes` et la PR #2 en brouillon pendant l’implémentation.
- Ne jamais utiliser SQLite, `/tmp/privdrop.db` ou `prisma/seed.db` en exécution, test, build ou production.
- Stocker tous les montants applicatifs en centimes entiers.
- Utiliser la branche Neon `preview` pour Vercel Preview et la branche Neon `main` pour Vercel Production.
- Seeder `preview` avec environ 100 produits, 50 clients et 200 commandes cohérentes.
- Seeder `main` uniquement avec le catalogue, les réglages non secrets et le compte administrateur initial.
- Ne jamais commiter de secret réel ni écrire les clés Stripe/CinetPay dans la table `Setting`.
- Interdire PayPal tant qu’un connecteur et un webhook complets n’existent pas.
- Refuser la promotion Production tant que CI, migrations, smoke tests Preview et logs Vercel ne sont pas validés.
- Chaque tâche se termine par des tests verts et un commit dédié.

---

## File Structure

### Nouveaux fichiers

- `vitest.config.ts` — configuration Vitest Node et tests séquentiels de base.
- `tests/setup/database.ts` — nettoyage et connexion PostgreSQL de test.
- `tests/money.test.ts` — conversions et calculs en centimes.
- `tests/order-transitions.test.ts` — matrice de statuts et rôles.
- `tests/coupons.integration.test.ts` — réservation concurrente et libération.
- `tests/checkout.integration.test.ts` — ordre commande/session et compensation d’échec.
- `tests/webhooks-stripe.test.ts` — signature, montant, devise, idempotence.
- `tests/webhooks-cinetpay.test.ts` — authentification, montant, devise, idempotence.
- `tests/returns.integration.test.ts` — fenêtre depuis livraison et unicité active.
- `tests/rate-limit.integration.test.ts` — seuils client/admin et expiration.
- `tests/emails.test.ts` — échappement HTML et déduplication.
- `lib/money.ts` — utilitaires centimes/EUR/XOF.
- `lib/order-transitions.ts` — matrice pure de transitions et autorisations.
- `lib/payment-verification.ts` — comparaison commune paiement attendu/reçu.
- `lib/rate-limit.ts` — limiteur PostgreSQL atomique.
- `lib/html.ts` — échappement HTML minimal et sûr.
- `lib/email-outbox.ts` — création idempotente et livraison contrôlée des e-mails.
- `prisma/seed/catalog.mjs` — catalogue déterministe partagé.
- `prisma/seed/preview.mjs` — données réalistes de préproduction.
- `prisma/seed/production.mjs` — données minimales de production.
- `prisma/migrations/<timestamp>_postgres_foundation/migration.sql` — schéma PostgreSQL initial.
- `scripts/smoke-preview.mjs` — smoke tests HTTP de la Preview.
- `.env.example` — variables documentées sans valeur sensible.

### Fichiers principalement modifiés

- `package.json`
- `prisma/schema.prisma`
- `lib/db.ts`
- `lib/catalog.ts`
- `lib/products.ts`
- `lib/coupons.ts`
- `lib/orders-server.ts`
- `lib/payments.ts`
- `lib/emails.ts`
- `lib/settings.ts`
- `lib/orders.ts`
- `app/api/checkout/route.ts`
- `app/api/webhooks/stripe/route.ts`
- `app/api/webhooks/cinetpay/route.ts`
- `app/api/admin/orders/route.ts`
- `app/api/account/returns/route.ts`
- `app/api/auth/login/route.ts`
- `app/api/admin/login/route.ts`
- `app/api/admin/settings/route.ts`
- `.github/workflows/ci.yml`

### Fichiers supprimés

- `prisma/prepare-deploy.mjs`
- tout fichier SQLite suivi par Git, notamment `prisma/seed.db` s’il existe.

---

### Task 1: Installer le socle de tests PostgreSQL

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`
- Create: `tests/setup/database.ts`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: `DATABASE_URL_TEST` ou `DATABASE_URL` pointant vers PostgreSQL.
- Produces: scripts `test`, `test:run`, `test:db:reset`; helper `resetDatabase(): Promise<void>`.

- [ ] **Step 1: Ajouter les dépendances et scripts de test**

```json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "test:db:reset": "prisma migrate reset --force --skip-seed"
  },
  "devDependencies": {
    "@vitest/coverage-v8": "^3.2.4",
    "tsx": "^4.20.3",
    "vitest": "^3.2.4"
  }
}
```

Run: `npm install`
Expected: `package-lock.json` mis à jour sans erreur de résolution.

- [ ] **Step 2: Créer la configuration Vitest**

```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    sequence: { concurrent: false },
    pool: "forks",
    poolOptions: { forks: { singleFork: true } },
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
```

- [ ] **Step 3: Créer le helper de nettoyage**

```ts
// tests/setup/database.ts
import { db } from "@/lib/db";

export async function resetDatabase(): Promise<void> {
  await db.$transaction([
    db.webhookEvent.deleteMany(),
    db.emailEvent.deleteMany(),
    db.returnRequest.deleteMany(),
    db.couponReservation.deleteMany(),
    db.payment.deleteMany(),
    db.orderItem.deleteMany(),
    db.order.deleteMany(),
    db.rateLimitBucket.deleteMany(),
    db.session.deleteMany(),
    db.adminSession.deleteMany(),
    db.review.deleteMany(),
    db.wishlistItem.deleteMany(),
    db.address.deleteMany(),
    db.user.deleteMany(),
    db.supplierProductLink.deleteMany(),
    db.supplier.deleteMany(),
    db.productImage.deleteMany(),
    db.productVariant.deleteMany(),
    db.product.deleteMany(),
    db.category.deleteMany(),
    db.coupon.deleteMany(),
    db.adminUser.deleteMany(),
    db.auditLog.deleteMany(),
    db.setting.deleteMany(),
  ]);
}
```

- [ ] **Step 4: Vérifier l’échec attendu avant le nouveau schéma**

Run: `npm run test:run`
Expected: FAIL de compilation Prisma sur les modèles `WebhookEvent`, `EmailEvent`, `CouponReservation` et `RateLimitBucket` non encore définis.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json vitest.config.ts tests/setup/database.ts .gitignore
git commit -m "test: add PostgreSQL test harness"
```

---

### Task 2: Remplacer le schéma SQLite par PostgreSQL et les montants flottants

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/<timestamp>_postgres_foundation/migration.sql`
- Modify: `lib/db.ts`
- Delete: `prisma/prepare-deploy.mjs`
- Delete: `prisma/seed.db`
- Create: `tests/money.test.ts`
- Create: `lib/money.ts`

**Interfaces:**
- Produces: `eurToCents(value: number): number`, `centsToEur(value: number): number`, `xofFromEurCents(value: number): number`, `formatEurCents(value: number): string`.
- Produces Prisma models `Payment`, `CouponReservation`, `WebhookEvent`, `EmailEvent`, `RateLimitBucket`.

- [ ] **Step 1: Écrire les tests monétaires en échec**

```ts
import { describe, expect, it } from "vitest";
import { centsToEur, eurToCents, formatEurCents, xofFromEurCents } from "@/lib/money";

describe("money", () => {
  it("convertit sans dérive binaire", () => {
    expect(eurToCents(19.99)).toBe(1999);
    expect(centsToEur(1999)).toBe(19.99);
    expect(formatEurCents(1999)).toBe("19,99 €");
  });

  it("arrondit CinetPay au multiple de cinq XOF", () => {
    expect(xofFromEurCents(1000) % 5).toBe(0);
  });
});
```

Run: `npm run test:run -- tests/money.test.ts`
Expected: FAIL avec module `@/lib/money` absent.

- [ ] **Step 2: Implémenter les utilitaires monétaires**

```ts
// lib/money.ts
const XOF_PER_EUR = 655.957;

export function eurToCents(value: number): number {
  if (!Number.isFinite(value)) throw new TypeError("Montant EUR invalide");
  return Math.round(value * 100);
}

export function centsToEur(value: number): number {
  if (!Number.isInteger(value)) throw new TypeError("Montant en centimes invalide");
  return value / 100;
}

export function xofFromEurCents(value: number): number {
  const raw = (value / 100) * XOF_PER_EUR;
  return Math.max(5, Math.ceil(raw / 5) * 5);
}

export function formatEurCents(value: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value / 100);
}
```

- [ ] **Step 3: Remplacer le datasource et définir les enums**

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum OrderStatus { pending paid shipped delivered cancelled }
enum PaymentProvider { stripe cinetpay demo }
enum PaymentStatus { pending paid failed expired cancelled }
enum PaymentMethod { card momo }
enum CouponReservationStatus { reserved consumed released }
enum EmailEventType { order_paid order_shipped }
enum DeliveryStatus { pending processing sent failed }
```

- [ ] **Step 4: Convertir les champs monétaires et ajouter les dates métier**

```prisma
model Product {
  // champs existants conservés
  priceCents     Int
  compareAtCents Int?
}

model ProductVariant { priceCents Int? }
model Order {
  status        OrderStatus @default(pending)
  method        PaymentMethod
  subtotalCents Int
  shippingCents Int
  discountCents Int @default(0)
  totalCents    Int
  paidAt        DateTime?
  shippedAt     DateTime?
  deliveredAt   DateTime?
  cancelledAt   DateTime?
  payment       Payment?
  couponReservation CouponReservation?
  emailEvents   EmailEvent[]
}
model OrderItem { priceCents Int }
model SupplierProductLink { costCents Int; shippingCostCents Int @default(0) }
model Coupon { value Int; minSubtotalCents Int @default(0); reservations CouponReservation[] }
```

- [ ] **Step 5: Ajouter les modèles transactionnels**

```prisma
model Payment {
  id                    String @id @default(cuid())
  orderId               String @unique
  order                 Order @relation(fields: [orderId], references: [id], onDelete: Cascade)
  provider              PaymentProvider
  status                PaymentStatus @default(pending)
  providerSessionId     String?
  providerTransactionId String?
  amount                Int
  currency              String
  checkoutUrl           String?
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt
}

model CouponReservation {
  id        String @id @default(cuid())
  couponId  String
  coupon    Coupon @relation(fields: [couponId], references: [id], onDelete: Cascade)
  orderId   String @unique
  order     Order @relation(fields: [orderId], references: [id], onDelete: Cascade)
  status    CouponReservationStatus @default(reserved)
  expiresAt DateTime
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  @@index([couponId, status])
}

model WebhookEvent {
  id         String @id @default(cuid())
  provider   PaymentProvider
  externalId String
  receivedAt DateTime @default(now())
  @@unique([provider, externalId])
}

model EmailEvent {
  id        String @id @default(cuid())
  orderId   String
  order     Order @relation(fields: [orderId], references: [id], onDelete: Cascade)
  type      EmailEventType
  status    DeliveryStatus @default(pending)
  attempts  Int @default(0)
  lastError String?
  sentAt    DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  @@unique([orderId, type])
}

model RateLimitBucket {
  key          String @id
  count        Int
  windowStart  DateTime
  blockedUntil DateTime?
  expiresAt    DateTime
  updatedAt    DateTime @updatedAt
  @@index([expiresAt])
}
```

- [ ] **Step 6: Rendre les retours uniques lorsqu’ils sont actifs**

```prisma
model ReturnRequest {
  // champs existants conservés
  activeSlot Int?
  @@unique([orderId, activeSlot])
}
```

`activeSlot` vaut `1` pour `requested` et `approved`, puis `null` pour `refused` et `refunded`.

- [ ] **Step 7: Simplifier le singleton Prisma**

```ts
import { PrismaClient } from "@prisma/client";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL est obligatoire");
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const db = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
```

- [ ] **Step 8: Générer et vérifier la migration**

Run: `npx prisma format && npx prisma validate && npx prisma generate`
Expected: trois commandes terminées avec code 0.

Run: `npx prisma migrate dev --name postgres_foundation`
Expected: migration créée et appliquée à la base PostgreSQL de développement.

- [ ] **Step 9: Exécuter les tests monétaires**

Run: `npm run test:run -- tests/money.test.ts`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add prisma/schema.prisma prisma/migrations lib/db.ts lib/money.ts tests/money.test.ts
git rm prisma/prepare-deploy.mjs prisma/seed.db
git commit -m "feat: migrate persistence to PostgreSQL"
```

---

### Task 3: Construire les seeds Preview et Production cohérents

**Files:**
- Create: `prisma/seed/catalog.mjs`
- Create: `prisma/seed/helpers.mjs`
- Create: `prisma/seed/preview.mjs`
- Create: `prisma/seed/production.mjs`
- Modify: `prisma/seed.mjs`
- Modify: `package.json`
- Create: `tests/seed.integration.test.ts`

**Interfaces:**
- Produces scripts `db:seed:preview`, `db:seed:production`.
- Preview deterministic seed password comes from `SEED_TEST_PASSWORD`; production admin password comes from `INITIAL_ADMIN_PASSWORD`.

- [ ] **Step 1: Écrire le test de cardinalité du seed Preview**

```ts
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { resetDatabase } from "./setup/database";

beforeAll(resetDatabase);

describe("preview seed", () => {
  it("crée un jeu cohérent", async () => {
    expect(await db.product.count()).toBe(100);
    expect(await db.user.count()).toBe(50);
    expect(await db.order.count()).toBe(200);
    expect(await db.order.count({ where: { status: "delivered", deliveredAt: null } })).toBe(0);
    expect(await db.payment.count({ where: { status: "paid", order: { status: "pending" } } })).toBe(0);
  });
});
```

- [ ] **Step 2: Extraire le catalogue partagé**

`prisma/seed/catalog.mjs` exporte 10 catégories et génère 100 produits déterministes à partir de familles de noms, avec 1 à 6 variantes selon la catégorie, prix en centimes, SKU uniques, images et fournisseurs cohérents.

```js
export const categories = [
  { slug: "figurines", title: "Figurines", position: 0 },
  { slug: "streetwear", title: "Streetwear", position: 1 },
  { slug: "decoration", title: "Décoration", position: 2 },
  { slug: "accessoires", title: "Accessoires", position: 3 },
  { slug: "gaming", title: "Gaming", position: 4 },
  { slug: "papeterie", title: "Papeterie", position: 5 },
  { slug: "bijoux", title: "Bijoux", position: 6 },
  { slug: "cosplay", title: "Cosplay", position: 7 },
  { slug: "maison", title: "Maison", position: 8 },
  { slug: "collectors", title: "Collectors", position: 9 },
];
```

- [ ] **Step 3: Générer les clients et commandes avec une graine fixe**

```js
const SEED = 20260717;
const ORDER_STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"];

function statusDates(status, createdAt) {
  const day = 86_400_000;
  return {
    paidAt: ["paid", "shipped", "delivered"].includes(status) ? new Date(createdAt.getTime() + day) : null,
    shippedAt: ["shipped", "delivered"].includes(status) ? new Date(createdAt.getTime() + 3 * day) : null,
    deliveredAt: status === "delivered" ? new Date(createdAt.getTime() + 15 * day) : null,
    cancelledAt: status === "cancelled" ? new Date(createdAt.getTime() + day) : null,
  };
}
```

Créer exactement 50 utilisateurs, 200 commandes, 200 paiements associés, au moins 20 retours, 8 coupons représentant les cas actif/futur/expiré/épuisé, 3 rôles admin et 40 journaux d’audit.

- [ ] **Step 4: Séparer le seed Production**

Le seed Production appelle uniquement le catalogue, crée les fournisseurs, les réglages non secrets et un owner. Il refuse de démarrer sans `INITIAL_ADMIN_EMAIL` et `INITIAL_ADMIN_PASSWORD`.

```js
if (!process.env.INITIAL_ADMIN_EMAIL || !process.env.INITIAL_ADMIN_PASSWORD) {
  throw new Error("INITIAL_ADMIN_EMAIL et INITIAL_ADMIN_PASSWORD sont obligatoires");
}
```

- [ ] **Step 5: Ajouter les scripts**

```json
{
  "scripts": {
    "db:migrate": "prisma migrate deploy",
    "db:seed:preview": "node prisma/seed/preview.mjs",
    "db:seed:production": "node prisma/seed/production.mjs"
  }
}
```

- [ ] **Step 6: Vérifier les seeds sur une base vide**

Run: `npm run test:db:reset && npm run db:seed:preview && npm run test:run -- tests/seed.integration.test.ts`
Expected: PASS et cardinalités exactes.

Run sur une base séparée: `npm run test:db:reset && npm run db:seed:production`
Expected: aucun utilisateur client et aucune commande.

- [ ] **Step 7: Commit**

```bash
git add prisma/seed package.json package-lock.json tests/seed.integration.test.ts prisma/seed.mjs
git commit -m "feat: add deterministic preview and production seeds"
```

---

### Task 4: Rendre les coupons réservables et atomiques

**Files:**
- Modify: `lib/coupons.ts`
- Create: `tests/coupons.integration.test.ts`

**Interfaces:**
- Produces: `reserveCoupon(tx, input): Promise<CouponReservationResult>`.
- Produces: `consumeCouponReservation(tx, orderId): Promise<void>`.
- Produces: `releaseCouponReservation(tx, orderId): Promise<void>`.

- [ ] **Step 1: Écrire le test de concurrence**

```ts
it("n’accorde qu’une réservation pour la dernière utilisation", async () => {
  const coupon = await db.coupon.create({
    data: { code: "LASTONE", type: "fixed", value: 500, maxUses: 1, active: true },
  });
  const attempts = await Promise.allSettled([
    reserveForNewOrder(coupon.id, "PD-A"),
    reserveForNewOrder(coupon.id, "PD-B"),
  ]);
  expect(attempts.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  expect(await db.couponReservation.count({ where: { status: "reserved" } })).toBe(1);
});
```

- [ ] **Step 2: Implémenter le calcul en centimes**

```ts
export function couponDiscountCents(coupon: Coupon, subtotalCents: number): number {
  const raw = coupon.type === "percent"
    ? Math.round((subtotalCents * coupon.value) / 100)
    : coupon.value;
  return Math.min(raw, subtotalCents);
}
```

- [ ] **Step 3: Réserver sous transaction sérialisable**

```ts
export async function reserveCoupon(
  tx: Prisma.TransactionClient,
  input: { codeRaw: string; subtotalCents: number; orderId: string; now?: Date },
): Promise<{ code: string; discountCents: number }> {
  const now = input.now ?? new Date();
  const code = input.codeRaw.trim().toUpperCase();
  const coupon = await tx.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.active) throw new CouponError("Code inconnu ou désactivé");
  const reserved = await tx.couponReservation.count({
    where: { couponId: coupon.id, status: "reserved", expiresAt: { gt: now } },
  });
  if (coupon.maxUses !== null && coupon.usedCount + reserved >= coupon.maxUses) {
    throw new CouponError("Ce code a atteint sa limite d'utilisation");
  }
  const discountCents = couponDiscountCents(coupon, input.subtotalCents);
  await tx.couponReservation.create({
    data: { couponId: coupon.id, orderId: input.orderId, expiresAt: new Date(now.getTime() + 30 * 60_000) },
  });
  return { code, discountCents };
}
```

La transaction appelante utilise `isolationLevel: Prisma.TransactionIsolationLevel.Serializable` et réessaie une fois sur conflit Prisma `P2034`.

- [ ] **Step 4: Consommer et libérer idempotemment**

```ts
export async function consumeCouponReservation(tx: Prisma.TransactionClient, orderId: string) {
  const changed = await tx.couponReservation.updateMany({
    where: { orderId, status: "reserved" },
    data: { status: "consumed" },
  });
  if (changed.count === 1) {
    const reservation = await tx.couponReservation.findUniqueOrThrow({ where: { orderId } });
    await tx.coupon.update({ where: { id: reservation.couponId }, data: { usedCount: { increment: 1 } } });
  }
}

export async function releaseCouponReservation(tx: Prisma.TransactionClient, orderId: string) {
  await tx.couponReservation.updateMany({
    where: { orderId, status: "reserved" },
    data: { status: "released" },
  });
}
```

- [ ] **Step 5: Tester consommation, libération et expiration**

Run: `npm run test:run -- tests/coupons.integration.test.ts`
Expected: PASS, y compris les deux réservations concurrentes.

- [ ] **Step 6: Commit**

```bash
git add lib/coupons.ts tests/coupons.integration.test.ts
git commit -m "feat: reserve coupons atomically"
```

---

### Task 5: Créer la commande avant la session de paiement

**Files:**
- Modify: `lib/payments.ts`
- Modify: `lib/orders-server.ts`
- Modify: `app/api/checkout/route.ts`
- Create: `tests/checkout.integration.test.ts`

**Interfaces:**
- Produces: `newOrderReference(): string`.
- Produces: `createPendingOrder(input): Promise<ServerOrder>`.
- Produces: `createCheckoutSession(input & { reference; amount; currency }): Promise<CheckoutSession>`.
- `CheckoutSession` contient `provider`, `providerSessionId`, `providerTransactionId`, `url`, `demo`.

- [ ] **Step 1: Écrire le test ordre des opérations**

```ts
it("persiste commande et paiement avant l’appel fournisseur", async () => {
  provider.create.mockImplementation(async ({ reference }) => {
    expect(await db.order.findUnique({ where: { reference } })).not.toBeNull();
    expect(await db.payment.findFirst({ where: { order: { reference } } })).not.toBeNull();
    return { providerSessionId: "cs_test_1", url: "https://checkout.example/1" };
  });
  const response = await submitCheckout();
  expect(response.status).toBe(200);
});
```

- [ ] **Step 2: Retirer PayPal des types et du schéma Zod**

```ts
export type PaymentMethod = "card" | "momo";
// checkoutSchema
method: z.enum(["card", "momo"]),
```

- [ ] **Step 3: Faire accepter la référence au connecteur**

```ts
export interface CheckoutInput {
  reference: string;
  lines: CheckoutLine[];
  amount: number;
  currency: "EUR" | "XOF";
  method: PaymentMethod;
  customer: CheckoutCustomer;
  origin: string;
}

export interface CheckoutSession {
  provider: "stripe" | "cinetpay" | "demo";
  providerSessionId: string | null;
  providerTransactionId: string | null;
  url: string;
  demo: boolean;
}
```

Stripe retourne et stocke `session.id`; CinetPay stocke la référence retournée et la devise/montant envoyés.

- [ ] **Step 4: Créer commande, paiement et coupon dans une transaction**

```ts
const draft = await db.$transaction(async (tx) => {
  const order = await tx.order.create({ data: orderData });
  const coupon = payload.couponCode
    ? await reserveCoupon(tx, { codeRaw: payload.couponCode, subtotalCents, orderId: order.id })
    : null;
  const totalCents = Math.max(0, subtotalCents - (coupon?.discountCents ?? 0) + shippingCents);
  const payment = await tx.payment.create({
    data: {
      orderId: order.id,
      provider: payload.method === "card" ? "stripe" : "cinetpay",
      amount: payload.method === "card" ? totalCents : xofFromEurCents(totalCents),
      currency: payload.method === "card" ? "EUR" : "XOF",
    },
  });
  return { order, payment, totalCents };
}, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
```

- [ ] **Step 5: Appeler le fournisseur puis enregistrer ses identifiants**

```ts
try {
  const session = await createCheckoutSession({
    reference: draft.order.reference,
    amount: draft.payment.amount,
    currency: draft.payment.currency as "EUR" | "XOF",
    // autres champs
  });
  await db.payment.update({
    where: { id: draft.payment.id },
    data: {
      providerSessionId: session.providerSessionId,
      providerTransactionId: session.providerTransactionId,
      checkoutUrl: session.url,
    },
  });
} catch (error) {
  await cancelPendingOrder(draft.order.reference, "provider_setup_failed");
  throw error;
}
```

- [ ] **Step 6: Marquer les paiements démo uniquement en Preview**

Le mode démo exige `VERCEL_ENV === "preview"` et `ALLOW_DEMO_PAYMENTS === "true"`. Il est refusé en Production même si la variable est mal configurée.

- [ ] **Step 7: Tester la compensation fournisseur**

Run: `npm run test:run -- tests/checkout.integration.test.ts`
Expected: PASS; un fournisseur en erreur laisse la commande `cancelled`, le paiement `failed` et le coupon `released`.

- [ ] **Step 8: Commit**

```bash
git add lib/payments.ts lib/orders-server.ts app/api/checkout/route.ts tests/checkout.integration.test.ts
git commit -m "fix: create orders before payment sessions"
```

---

### Task 6: Vérifier complètement les webhooks Stripe et CinetPay

**Files:**
- Create: `lib/payment-verification.ts`
- Modify: `app/api/webhooks/stripe/route.ts`
- Modify: `app/api/webhooks/cinetpay/route.ts`
- Modify: `lib/orders-server.ts`
- Create: `tests/webhooks-stripe.test.ts`
- Create: `tests/webhooks-cinetpay.test.ts`

**Interfaces:**
- Produces: `verifyPaymentMatch(expected, received): PaymentMismatch[]`.
- Produces: `confirmPayment(input): Promise<{ state: "confirmed" | "duplicate" | "retry" }>`.

- [ ] **Step 1: Écrire les tests de comparaison**

```ts
it("refuse une devise ou un montant différent", () => {
  expect(verifyPaymentMatch(
    { amount: 1999, currency: "EUR", providerSessionId: "cs_1" },
    { amount: 2000, currency: "EUR", providerSessionId: "cs_1" },
  )).toContain("amount");
  expect(verifyPaymentMatch(
    { amount: 1999, currency: "EUR", providerSessionId: "cs_1" },
    { amount: 1999, currency: "USD", providerSessionId: "cs_1" },
  )).toContain("currency");
});
```

- [ ] **Step 2: Implémenter le comparateur commun**

```ts
export type PaymentMismatch = "amount" | "currency" | "providerSessionId" | "status";

export function verifyPaymentMatch(expected: ExpectedPayment, received: ReceivedPayment): PaymentMismatch[] {
  const errors: PaymentMismatch[] = [];
  if (expected.amount !== received.amount) errors.push("amount");
  if (expected.currency.toUpperCase() !== received.currency.toUpperCase()) errors.push("currency");
  if (expected.providerSessionId && expected.providerSessionId !== received.providerSessionId) errors.push("providerSessionId");
  if (!received.paid) errors.push("status");
  return errors;
}
```

- [ ] **Step 3: Étendre le payload Stripe attendu**

```ts
type StripeCheckoutSession = {
  id: string;
  client_reference_id: string | null;
  payment_status: string;
  amount_total: number | null;
  currency: string | null;
  payment_intent?: string | null;
};
```

Accepter `checkout.session.completed` uniquement avec `payment_status === "paid"`, `amount_total` entier, `currency` présente et `id` identique au paiement enregistré.

- [ ] **Step 4: Rendre le webhook idempotent et réessayable**

```ts
const known = await db.payment.findFirst({ where: { order: { reference }, provider: "stripe" }, include: { order: true } });
if (!known) return NextResponse.json({ error: "Paiement pas encore visible" }, { status: 503 });

try {
  await db.webhookEvent.create({ data: { provider: "stripe", externalId: event.id } });
} catch (error) {
  if (isUniqueConstraint(error)) return NextResponse.json({ received: true, duplicate: true });
  throw error;
}
```

La confirmation s’exécute dans une transaction : paiement `pending -> paid`, commande `pending -> paid`, `paidAt`, consommation du coupon et insertion de l’événement e-mail.

- [ ] **Step 5: Vérifier CinetPay avec une interrogation serveur**

Après validation du token/signature de notification, appeler l’endpoint officiel de vérification CinetPay avec `transaction_id`, `site_id` et clé serveur. Ne jamais faire confiance uniquement aux champs POST entrants. Comparer le statut accepté, le montant, la devise, le `site_id` et la référence avec `Payment`.

```ts
const verification = await verifyCinetPayTransaction({ transactionId: reference, apiKey, siteId });
const mismatches = verifyPaymentMatch(expected, {
  amount: verification.amount,
  currency: verification.currency,
  providerSessionId: verification.transactionId,
  paid: verification.status === "ACCEPTED",
});
```

- [ ] **Step 6: Tester signatures, doublons et mismatches**

Run: `npm run test:run -- tests/webhooks-stripe.test.ts tests/webhooks-cinetpay.test.ts`
Expected: PASS pour signature correcte; 400 pour signature invalide; 422 pour montant/devise incompatibles; 503 pour référence temporairement inconnue; 200 duplicate pour relivraison.

- [ ] **Step 7: Commit**

```bash
git add lib/payment-verification.ts lib/orders-server.ts app/api/webhooks/stripe/route.ts app/api/webhooks/cinetpay/route.ts tests/webhooks-stripe.test.ts tests/webhooks-cinetpay.test.ts
git commit -m "fix: verify payment webhooks end to end"
```

---

### Task 7: Encadrer les transitions administratives et les dates métier

**Files:**
- Create: `lib/order-transitions.ts`
- Modify: `lib/orders-server.ts`
- Modify: `app/api/admin/orders/route.ts`
- Create: `tests/order-transitions.test.ts`

**Interfaces:**
- Produces: `canTransitionOrder(from, to, role): boolean`.
- Produces: `transitionOrder(reference, to, actor): Promise<TransitionResult>`.

- [ ] **Step 1: Écrire la matrice de tests**

```ts
it.each([
  ["pending", "paid", "manager", true],
  ["pending", "shipped", "owner", false],
  ["paid", "shipped", "support", true],
  ["paid", "cancelled", "support", false],
  ["shipped", "delivered", "support", true],
  ["delivered", "pending", "owner", false],
])("%s -> %s par %s", (from, to, role, expected) => {
  expect(canTransitionOrder(from, to, role)).toBe(expected);
});
```

- [ ] **Step 2: Implémenter la matrice pure**

```ts
const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus, role: AdminRole): boolean {
  if (!transitions[from].includes(to)) return false;
  if ((to === "paid" || to === "cancelled") && role === "support") return false;
  return true;
}
```

- [ ] **Step 3: Appliquer la transition atomique avec date**

```ts
const timestampPatch = {
  paid: { paidAt: now },
  shipped: { shippedAt: now },
  delivered: { deliveredAt: now },
  cancelled: { cancelledAt: now },
  pending: {},
}[to];

const changed = await tx.order.updateMany({
  where: { reference, status: from },
  data: { status: to, ...timestampPatch },
});
if (changed.count !== 1) return { ok: false, reason: "conflict" };
```

Insérer un `AuditLog` avec acteur, ancien statut, nouveau statut et référence.

- [ ] **Step 4: Ne créer l’e-mail d’expédition qu’une fois**

Lors de la seule transition `paid -> shipped`, appeler `enqueueOrderEmail(tx, order.id, "order_shipped")`. La contrainte unique empêche tout doublon.

- [ ] **Step 5: Tester route et droits**

Run: `npm run test:run -- tests/order-transitions.test.ts`
Expected: PASS; la route renvoie 409 pour transition invalide et 403 pour rôle insuffisant.

- [ ] **Step 6: Commit**

```bash
git add lib/order-transitions.ts lib/orders-server.ts app/api/admin/orders/route.ts tests/order-transitions.test.ts
git commit -m "fix: enforce order transition policy"
```

---

### Task 8: Calculer les retours depuis la livraison et empêcher les doublons

**Files:**
- Modify: `app/api/account/returns/route.ts`
- Modify: `lib/orders-server.ts`
- Create: `tests/returns.integration.test.ts`

**Interfaces:**
- Produces: `isReturnEligible(order, now): { eligible: boolean; reason?: string }`.

- [ ] **Step 1: Écrire les cas limites**

```ts
it.each([
  [29, true],
  [30, true],
  [31, false],
])("retour à J+%i", async (days, expected) => {
  const order = deliveredOrder(daysAgo(days));
  expect(isReturnEligible(order, NOW).eligible).toBe(expected);
});
```

- [ ] **Step 2: Implémenter l’éligibilité**

```ts
export function isReturnEligible(order: Pick<Order, "status" | "deliveredAt">, now = new Date()) {
  if (order.status !== "delivered" || !order.deliveredAt) {
    return { eligible: false, reason: "La commande doit être livrée" };
  }
  const deadline = order.deliveredAt.getTime() + 30 * 86_400_000;
  return now.getTime() <= deadline
    ? { eligible: true }
    : { eligible: false, reason: "Le délai de retour de 30 jours est dépassé" };
}
```

- [ ] **Step 3: Créer la demande atomiquement**

```ts
return db.$transaction(async (tx) => {
  const order = await tx.order.findUnique({ where: { reference } });
  if (!order || !isReturnEligible(order).eligible) return undefined;
  return tx.returnRequest.create({
    data: { orderId: order.id, reason, status: "requested", activeSlot: 1 },
  });
});
```

Intercepter la contrainte unique Prisma `P2002` et répondre 409 sans créer de doublon.

- [ ] **Step 4: Libérer le slot pour les états terminaux**

`updateReturnRequest` définit `activeSlot: null` pour `refused` et `refunded`; le conserve à `1` pour `requested` et `approved`.

- [ ] **Step 5: Exécuter les tests**

Run: `npm run test:run -- tests/returns.integration.test.ts`
Expected: PASS, y compris deux requêtes concurrentes dont une seule réussit.

- [ ] **Step 6: Commit**

```bash
git add app/api/account/returns/route.ts lib/orders-server.ts tests/returns.integration.test.ts
git commit -m "fix: anchor returns to delivery date"
```

---

### Task 9: Ajouter un rate limiting persistant aux connexions

**Files:**
- Create: `lib/rate-limit.ts`
- Modify: `app/api/auth/login/route.ts`
- Modify: `app/api/admin/login/route.ts`
- Create: `tests/rate-limit.integration.test.ts`

**Interfaces:**
- Produces: `consumeRateLimit(input): Promise<{ allowed: boolean; retryAfterSeconds: number }>`.
- Clés: `login:user:<email>:<ip>` et `login:admin:<email>:<ip>`.

- [ ] **Step 1: Écrire le test de seuil**

```ts
it("bloque la sixième tentative pendant quinze minutes", async () => {
  for (let i = 0; i < 5; i += 1) {
    expect((await consumeRateLimit(INPUT)).allowed).toBe(true);
  }
  const blocked = await consumeRateLimit(INPUT);
  expect(blocked.allowed).toBe(false);
  expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Implémenter une mise à jour atomique PostgreSQL**

```ts
export async function consumeRateLimit(input: RateLimitInput) {
  const now = input.now ?? new Date();
  const expiresAt = new Date(now.getTime() + input.windowSeconds * 1000);
  const rows = await db.$queryRaw<RateLimitRow[]>`
    INSERT INTO "RateLimitBucket" ("key", "count", "windowStart", "blockedUntil", "expiresAt", "updatedAt")
    VALUES (${input.key}, 1, ${now}, NULL, ${expiresAt}, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN ${now} ELSE "RateLimitBucket"."windowStart" END,
      "expiresAt" = CASE WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN ${expiresAt} ELSE "RateLimitBucket"."expiresAt" END,
      "blockedUntil" = CASE WHEN "RateLimitBucket"."count" + 1 > ${input.limit} THEN ${expiresAt} ELSE "RateLimitBucket"."blockedUntil" END,
      "updatedAt" = ${now}
    RETURNING *
  `;
  const bucket = rows[0];
  const allowed = !bucket.blockedUntil || bucket.blockedUntil <= now;
  return { allowed, retryAfterSeconds: allowed ? 0 : Math.ceil((bucket.blockedUntil.getTime() - now.getTime()) / 1000) };
}
```

- [ ] **Step 3: Appliquer avant le calcul scrypt**

Les deux routes normalisent l’e-mail, extraient la première IP de `x-forwarded-for`, consomment la limite avant `verifyPassword`, puis renvoient :

```ts
return NextResponse.json(
  { error: "Trop de tentatives. Réessaie plus tard." },
  { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
);
```

- [ ] **Step 4: Nettoyer les buckets expirés sans bloquer la requête**

Après une connexion réussie, supprimer la clé exacte. Une suppression opportuniste `deleteMany({ where: { expiresAt: { lt: now } } })` s’exécute au maximum une fois sur cent requêtes.

- [ ] **Step 5: Exécuter les tests**

Run: `npm run test:run -- tests/rate-limit.integration.test.ts`
Expected: PASS pour client, admin, expiration et réinitialisation après succès.

- [ ] **Step 6: Commit**

```bash
git add lib/rate-limit.ts app/api/auth/login/route.ts app/api/admin/login/route.ts tests/rate-limit.integration.test.ts
git commit -m "feat: rate limit authentication attempts"
```

---

### Task 10: Sécuriser et fiabiliser les e-mails transactionnels

**Files:**
- Create: `lib/html.ts`
- Create: `lib/email-outbox.ts`
- Modify: `lib/emails.ts`
- Modify: `app/api/checkout/route.ts`
- Modify: `app/api/webhooks/stripe/route.ts`
- Modify: `app/api/webhooks/cinetpay/route.ts`
- Modify: `app/api/admin/orders/route.ts`
- Create: `tests/emails.test.ts`
- Modify: `package.json`

**Interfaces:**
- Produces: `escapeHtml(value: string): string`.
- Produces: `enqueueOrderEmail(tx, orderId, type): Promise<void>`.
- Produces: `deliverOrderEmail(eventId): Promise<void>`.

- [ ] **Step 1: Écrire le test d’échappement**

```ts
it("échappe les titres et suivis injectables", () => {
  expect(escapeHtml(`<img src=x onerror="alert(1)">`)).toBe("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
});
```

- [ ] **Step 2: Implémenter l’échappement**

```ts
export function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  })[char]!);
}
```

Tous les champs dynamiques dans `lib/emails.ts` passent par `escapeHtml`; les montants utilisent `formatEurCents`.

- [ ] **Step 3: Ajouter l’outbox idempotente**

```ts
export async function enqueueOrderEmail(tx: Prisma.TransactionClient, orderId: string, type: EmailEventType) {
  await tx.emailEvent.upsert({
    where: { orderId_type: { orderId, type } },
    create: { orderId, type },
    update: {},
  });
}
```

- [ ] **Step 4: Livrer avec timeout et statut**

```ts
export async function deliverOrderEmail(eventId: string): Promise<void> {
  const event = await db.emailEvent.findUnique({ where: { id: eventId }, include: { order: { include: orderInclude } } });
  if (!event || event.status === "sent") return;
  try {
    await Promise.race([
      sendEmailForEvent(event),
      new Promise((_, reject) => setTimeout(() => reject(new Error("email timeout")), 8_000)),
    ]);
    await db.emailEvent.update({ where: { id: event.id }, data: { status: "sent", sentAt: new Date(), attempts: { increment: 1 }, lastError: null } });
  } catch (error) {
    await db.emailEvent.update({ where: { id: event.id }, data: { status: "failed", attempts: { increment: 1 }, lastError: String(error).slice(0, 1000) } });
    throw error;
  }
}
```

- [ ] **Step 5: Utiliser `waitUntil` après le commit**

Ajouter `@vercel/functions`. Dans chaque route, après transaction :

```ts
import { waitUntil } from "@vercel/functions";
waitUntil(deliverOrderEmail(emailEvent.id).catch((error) => console.error("email delivery", error)));
```

Aucun `void sendOrderPaidEmail(...)` ne doit rester.

- [ ] **Step 6: Exécuter les tests**

Run: `npm run test:run -- tests/emails.test.ts`
Expected: PASS pour échappement, événement unique et relivraison idempotente.

- [ ] **Step 7: Commit**

```bash
git add lib/html.ts lib/email-outbox.ts lib/emails.ts app/api/checkout/route.ts app/api/webhooks/stripe/route.ts app/api/webhooks/cinetpay/route.ts app/api/admin/orders/route.ts tests/emails.test.ts package.json package-lock.json
git commit -m "fix: deliver transactional emails reliably"
```

---

### Task 11: Retirer PayPal, protéger les secrets et valider le cache navigateur

**Files:**
- Modify: `lib/settings.ts`
- Modify: `app/api/admin/settings/route.ts`
- Modify: `lib/orders.ts`
- Modify: `app/(site)/commande/page.tsx`
- Create: `tests/settings.test.ts`
- Create: `tests/local-orders.test.ts`
- Create: `.env.example`

**Interfaces:**
- `getSecret(key)` lit uniquement `process.env` pour les clés sensibles.
- `parseCachedOrders(value: string): ClientOrder[]` valide et limite le cache.

- [ ] **Step 1: Définir les clés exclusivement environnementales**

```ts
const SECRET_KEYS = new Set([
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "CINETPAY_API_KEY",
  "CINETPAY_SITE_ID",
  "RESEND_API_KEY",
]);

export async function getSecret(key: string): Promise<string | undefined> {
  if (!SECRET_KEYS.has(key)) throw new Error(`Clé secrète non autorisée: ${key}`);
  return process.env[key]?.trim() || undefined;
}
```

La route admin refuse toute écriture de ces clés avec HTTP 400 et n’affiche jamais leur valeur.

- [ ] **Step 2: Supprimer toute occurrence fonctionnelle de PayPal**

Run: `git grep -n -i paypal -- ':!docs/**'`
Expected avant modification: occurrences dans checkout/types/UI.

Après modification, la commande doit retourner zéro occurrence fonctionnelle.

- [ ] **Step 3: Valider le localStorage avec Zod**

```ts
const cachedOrderSchema = z.object({
  reference: z.string().min(1).max(80),
  createdAt: z.string().datetime(),
  totalEur: z.number().finite().nonnegative(),
}).passthrough();

export function parseCachedOrders(value: string): ClientOrder[] {
  if (value.length > 250_000) return [];
  try {
    const parsed = z.array(cachedOrderSchema).max(50).safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}
```

- [ ] **Step 4: Documenter les variables**

`.env.example` contient les noms uniquement : `DATABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CINETPAY_API_KEY`, `CINETPAY_SITE_ID`, `RESEND_API_KEY`, `RESEND_FROM`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, `SEED_TEST_PASSWORD`, `ALLOW_DEMO_PAYMENTS`.

- [ ] **Step 5: Exécuter les tests et la recherche**

Run: `npm run test:run -- tests/settings.test.ts tests/local-orders.test.ts`
Expected: PASS.

Run: `git grep -n -i paypal -- ':!docs/**'`
Expected: aucune occurrence.

- [ ] **Step 6: Commit**

```bash
git add lib/settings.ts app/api/admin/settings/route.ts lib/orders.ts app/'(site)'/commande/page.tsx tests/settings.test.ts tests/local-orders.test.ts .env.example
git commit -m "security: remove unsupported payments and stored secrets"
```

---

### Task 12: Adapter tout le catalogue et les DTO aux centimes

**Files:**
- Modify: `lib/catalog.ts`
- Modify: `lib/products.ts`
- Modify: `lib/orders-server.ts`
- Modify: pages et routes utilisant `priceEur`, `subtotalEur`, `shippingEur`, `discountEur`, `totalEur`, `costEur`, `shippingCostEur`.
- Create: `tests/catalog-money.test.ts`

**Interfaces:**
- Prisma reste en centimes; les DTO UI peuvent exposer des euros via des mappers centraux uniquement.

- [ ] **Step 1: Écrire le test du mapper catalogue**

```ts
it("convertit les centimes seulement à la frontière UI", () => {
  const product = mapProductRow({ priceCents: 1999, compareAtCents: 2499, variants: [] } as ProductRow);
  expect(product.priceEur).toBe(19.99);
  expect(product.compareAtEur).toBe(24.99);
});
```

- [ ] **Step 2: Centraliser les mappers**

```ts
export function mapProductRow(row: ProductRow): Product {
  return {
    ...row,
    priceEur: centsToEur(row.priceCents),
    compareAtEur: row.compareAtCents === null ? null : centsToEur(row.compareAtCents),
    variants: row.variants.map((variant) => ({
      ...variant,
      priceEur: variant.priceCents === null ? null : centsToEur(variant.priceCents),
    })),
  };
}
```

- [ ] **Step 3: Éliminer les écritures Float**

Run: `git grep -n 'priceEur\|subtotalEur\|shippingEur\|discountEur\|totalEur\|costEur\|shippingCostEur' -- '*.ts' '*.tsx' '*.mjs'`

Chaque occurrence restante doit être une propriété DTO de lecture ou une conversion explicite à la frontière. Aucun objet Prisma `data:` ne reçoit un champ EUR flottant.

- [ ] **Step 4: Exécuter les tests et le typecheck**

Run: `npm run test:run -- tests/catalog-money.test.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib app prisma tests app
git commit -m "refactor: use integer money across persistence"
```

---

### Task 13: Renforcer CI, migrations et build Vercel

**Files:**
- Modify: `package.json`
- Modify: `.github/workflows/ci.yml`
- Create: `scripts/smoke-preview.mjs`
- Modify: `README.md`

**Interfaces:**
- Build: `prisma generate && next build`.
- CI PostgreSQL service: `postgres:17-alpine`.
- Smoke script consomme `PREVIEW_URL`.

- [ ] **Step 1: Corriger les scripts de build**

```json
{
  "scripts": {
    "build": "prisma generate && next build",
    "check": "npm run lint && npm run typecheck && npm run test:run && npm run build",
    "smoke:preview": "node scripts/smoke-preview.mjs"
  }
}
```

- [ ] **Step 2: Ajouter PostgreSQL à GitHub Actions**

```yaml
services:
  postgres:
    image: postgres:17-alpine
    env:
      POSTGRES_USER: privdrop
      POSTGRES_PASSWORD: privdrop
      POSTGRES_DB: privdrop_test
    ports:
      - 5432:5432
    options: >-
      --health-cmd="pg_isready -U privdrop -d privdrop_test"
      --health-interval=5s
      --health-timeout=5s
      --health-retries=10
env:
  DATABASE_URL: postgresql://privdrop:privdrop@localhost:5432/privdrop_test?schema=public
```

- [ ] **Step 3: Exécuter migration, tests et build dans cet ordre**

```yaml
- name: Validate Prisma schema
  run: npx prisma validate
- name: Apply migrations
  run: npx prisma migrate deploy
- name: Tests
  run: npm run test:run
- name: Lint
  run: npm run lint
- name: Typecheck
  run: npm run typecheck
- name: Production build
  env:
    NODE_ENV: production
  run: npm run build
```

- [ ] **Step 4: Créer le smoke test HTTP**

```js
const base = process.env.PREVIEW_URL;
if (!base) throw new Error("PREVIEW_URL obligatoire");
for (const path of ["/", "/boutique", "/api/products"]) {
  const response = await fetch(new URL(path, base), { redirect: "follow" });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
}
console.log("Preview smoke test OK");
```

Ajouter ensuite des appels contrôlés d’inscription, connexion, panier et checkout démo sur Preview avec un e-mail unique par exécution.

- [ ] **Step 5: Exécuter la chaîne complète localement**

Run: `npm ci && npx prisma migrate deploy && npm run test:run && npm run lint && npm run typecheck && npm run build`
Expected: code 0 pour chaque commande.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json .github/workflows/ci.yml scripts/smoke-preview.mjs README.md
git commit -m "ci: validate PostgreSQL migrations and tests"
```

---

### Task 14: Provisionner Neon, déployer Preview puis Production

**Files:**
- No repository code unless deployment reveals a required fix.
- External resources: Neon project `privdrop-production`, branches `main` and `preview`, Vercel project PrivDrop.

**Interfaces:**
- Neon `preview` connection string -> Vercel Preview `DATABASE_URL`.
- Neon `main` connection string -> Vercel Production `DATABASE_URL`.

- [ ] **Step 1: Vérifier la CI du dernier commit**

Avec le connecteur GitHub, lire le workflow du SHA de tête.
Expected: migration, tests, lint, typecheck et build tous verts.

- [ ] **Step 2: Créer le projet Neon dédié**

Avec le connecteur Neon, créer `privdrop-production` dans l’organisation Vercel liée. Noter `projectId`, `mainBranchId`, région et version PostgreSQL.
Expected: projet PostgreSQL 17 accessible.

- [ ] **Step 3: Créer la branche Neon Preview**

Créer `preview` depuis `main`, puis récupérer deux chaînes de connexion poolées distinctes.
Expected: les deux URLs ont des identifiants de branche différents.

- [ ] **Step 4: Appliquer migrations et seed Preview**

Sur `preview` uniquement : exécuter `prisma migrate deploy`, puis `db:seed:preview`. Vérifier par requêtes : 100 produits, 50 clients, 200 commandes, aucune incohérence entre statuts et dates.
Expected: toutes les vérifications SQL retournent zéro anomalie.

- [ ] **Step 5: Relier les variables Vercel Preview**

Configurer `DATABASE_URL` Preview avec Neon `preview`; ajouter secrets de test Stripe/CinetPay, `ALLOW_DEMO_PAYMENTS=true`, `INITIAL_ADMIN_*`, `SEED_TEST_PASSWORD` et expéditeur e-mail de test. Ne jamais exposer ces valeurs dans GitHub ou les messages de PR.

Si le connecteur Vercel ne retourne toujours aucune équipe ou ne permet pas les variables d’environnement, arrêter le déploiement et demander à l’utilisateur de réautoriser l’équipe Vercel. Ne pas prétendre que le déploiement a réussi.

- [ ] **Step 6: Déployer Vercel Preview**

Déployer la branche `agent/code-review-bugfixes` et récupérer l’URL exacte.
Expected: statut Vercel `READY`.

- [ ] **Step 7: Exécuter les smoke tests Preview**

Run: `PREVIEW_URL=https://<deployment>.vercel.app npm run smoke:preview`
Expected: catalogue, auth, panier, checkout démo, webhook simulé, admin, transition, retour et e-mail de test validés.

- [ ] **Step 8: Inspecter les logs Vercel**

Lire les erreurs runtime et les logs de build pour `/api/checkout`, `/api/webhooks/stripe`, `/api/webhooks/cinetpay`, `/api/auth/login`, `/api/admin/login`.
Expected: aucune erreur 5xx inexpliquée, aucun secret imprimé, aucune connexion SQLite.

- [ ] **Step 9: Préparer la migration Neon main**

Appliquer le schéma d’abord dans une branche temporaire Neon et vérifier les tables, contraintes et indexes. Présenter le résultat et obtenir le consentement explicite requis par le connecteur Neon avant d’appliquer à `main`.

- [ ] **Step 10: Appliquer le seed Production**

Sur Neon `main`, exécuter uniquement `db:seed:production`. Vérifier : 100 produits, zéro client fictif, zéro commande fictive, owner actif, zéro clé de paiement en table `Setting`.

- [ ] **Step 11: Relier les variables Vercel Production**

Configurer `DATABASE_URL` Production avec Neon `main`, secrets réels et `ALLOW_DEMO_PAYMENTS=false` ou variable absente.

- [ ] **Step 12: Déployer en Production**

Promouvoir uniquement le SHA exact validé en Preview. Récupérer le domaine, vérifier le statut `READY`, exécuter les smoke tests non destructifs et inspecter les logs.

- [ ] **Step 13: Finaliser la PR**

Ajouter à la PR #2 un commentaire récapitulatif avec : migrations, tests, SHA, URL Preview, URL Production, résultats de smoke tests, identifiants Neon non secrets et risques résiduels. Passer la PR hors brouillon uniquement après validation Production.

- [ ] **Step 14: Commit de corrections de déploiement, seulement si nécessaire**

```bash
git add <fichiers réellement corrigés>
git commit -m "fix: resolve verified deployment issue"
```

Rejouer intégralement Task 13 et les étapes Preview avant de promouvoir ce nouveau SHA.

---

## Self-Review

- Les dix points de revue sont couverts : PostgreSQL, course checkout/webhook, validation paiement, transitions, retours, coupons, centimes, rate limiting, retrait PayPal, e-mails.
- Les deux risques additionnels sont également couverts : secrets non stockés en clair et validation du cache localStorage.
- Le plan contient une tâche explicite pour les données Preview réalistes et une autre pour le déploiement Preview puis Production.
- Aucun passage Production n’est autorisé sans validation de la Preview et consentement de migration Neon `main`.
- Les signatures et types partagés sont cohérents entre tâches : montants `Int`, `PaymentMethod` sans PayPal, réservations liées à `orderId`, outbox unique par commande/type.
