-- CreateTable
CREATE TABLE "Coupon" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" REAL NOT NULL,
    "minSubtotalEur" REAL NOT NULL DEFAULT 0,
    "startsAt" DATETIME,
    "endsAt" DATETIME,
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Order" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reference" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "demo" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT,
    "method" TEXT NOT NULL,
    "custName" TEXT NOT NULL,
    "custEmail" TEXT NOT NULL,
    "custAddress" TEXT NOT NULL,
    "custCity" TEXT NOT NULL,
    "custCountry" TEXT NOT NULL,
    "custPhone" TEXT NOT NULL,
    "subtotalEur" REAL NOT NULL,
    "shippingEur" REAL NOT NULL,
    "totalEur" REAL NOT NULL,
    "tracking" TEXT,
    "internalNotes" TEXT NOT NULL DEFAULT '',
    "couponCode" TEXT,
    "discountEur" REAL NOT NULL DEFAULT 0,
    CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Order" ("createdAt", "custAddress", "custCity", "custCountry", "custEmail", "custName", "custPhone", "demo", "id", "internalNotes", "method", "reference", "shippingEur", "status", "subtotalEur", "totalEur", "tracking", "updatedAt", "userId") SELECT "createdAt", "custAddress", "custCity", "custCountry", "custEmail", "custName", "custPhone", "demo", "id", "internalNotes", "method", "reference", "shippingEur", "status", "subtotalEur", "totalEur", "tracking", "updatedAt", "userId" FROM "Order";
DROP TABLE "Order";
ALTER TABLE "new_Order" RENAME TO "Order";
CREATE UNIQUE INDEX "Order_reference_key" ON "Order"("reference");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_code_key" ON "Coupon"("code");
