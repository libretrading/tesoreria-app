-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_RecurringItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "description" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'altro',
    "amount" DECIMAL NOT NULL,
    "frequency" TEXT NOT NULL,
    "nextDueDate" DATETIME NOT NULL,
    "note" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "counterpartyId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RecurringItem_counterpartyId_fkey" FOREIGN KEY ("counterpartyId") REFERENCES "Counterparty" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_RecurringItem" ("active", "amount", "category", "createdAt", "description", "frequency", "id", "nextDueDate", "note", "type", "updatedAt") SELECT "active", "amount", "category", "createdAt", "description", "frequency", "id", "nextDueDate", "note", "type", "updatedAt" FROM "RecurringItem";
DROP TABLE "RecurringItem";
ALTER TABLE "new_RecurringItem" RENAME TO "RecurringItem";
CREATE INDEX "RecurringItem_category_idx" ON "RecurringItem"("category");
CREATE INDEX "RecurringItem_counterpartyId_idx" ON "RecurringItem"("counterpartyId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
