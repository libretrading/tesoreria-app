-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_BankFacility" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bankId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "plafond" DECIMAL NOT NULL,
    "usedAmount" DECIMAL NOT NULL DEFAULT 0,
    "interestRate" DECIMAL,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BankFacility_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_BankFacility" ("bankId", "createdAt", "endDate", "id", "interestRate", "note", "plafond", "startDate", "type", "updatedAt") SELECT "bankId", "createdAt", "endDate", "id", "interestRate", "note", "plafond", "startDate", "type", "updatedAt" FROM "BankFacility";
DROP TABLE "BankFacility";
ALTER TABLE "new_BankFacility" RENAME TO "BankFacility";
CREATE INDEX "BankFacility_bankId_idx" ON "BankFacility"("bankId");
CREATE INDEX "BankFacility_type_idx" ON "BankFacility"("type");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
