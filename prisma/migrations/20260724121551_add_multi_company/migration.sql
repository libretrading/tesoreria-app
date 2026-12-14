/*
  Warnings:

  - Added the required column `companyId` to the `AlertThreshold` table without a default value. This is not possible if the table is not empty.
  - Added the required column `companyId` to the `Bank` table without a default value. This is not possible if the table is not empty.
  - Added the required column `companyId` to the `BankBalanceSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `companyId` to the `BankFacility` table without a default value. This is not possible if the table is not empty.
  - Added the required column `companyId` to the `Counterparty` table without a default value. This is not possible if the table is not empty.
  - Added the required column `companyId` to the `FinancialSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `companyId` to the `LoanScheduleRow` table without a default value. This is not possible if the table is not empty.
  - Added the required column `companyId` to the `Payable` table without a default value. This is not possible if the table is not empty.
  - Added the required column `companyId` to the `Receivable` table without a default value. This is not possible if the table is not empty.
  - Added the required column `companyId` to the `RecurringItem` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AlertThreshold" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" DECIMAL NOT NULL,
    "bankId" TEXT,
    "note" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AlertThreshold_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AlertThreshold_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AlertThreshold" ("active", "bankId", "createdAt", "id", "note", "type", "updatedAt", "value") SELECT "active", "bankId", "createdAt", "id", "note", "type", "updatedAt", "value" FROM "AlertThreshold";
DROP TABLE "AlertThreshold";
ALTER TABLE "new_AlertThreshold" RENAME TO "AlertThreshold";
CREATE INDEX "AlertThreshold_companyId_idx" ON "AlertThreshold"("companyId");
CREATE INDEX "AlertThreshold_bankId_idx" ON "AlertThreshold"("bankId");
CREATE INDEX "AlertThreshold_type_idx" ON "AlertThreshold"("type");
CREATE TABLE "new_Bank" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Bank_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Bank" ("createdAt", "id", "name", "note", "updatedAt") SELECT "createdAt", "id", "name", "note", "updatedAt" FROM "Bank";
DROP TABLE "Bank";
ALTER TABLE "new_Bank" RENAME TO "Bank";
CREATE INDEX "Bank_companyId_idx" ON "Bank"("companyId");
CREATE TABLE "new_BankBalanceSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "bankId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "balance" DECIMAL NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BankBalanceSnapshot_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_BankBalanceSnapshot" ("balance", "bankId", "createdAt", "date", "id", "note") SELECT "balance", "bankId", "createdAt", "date", "id", "note" FROM "BankBalanceSnapshot";
DROP TABLE "BankBalanceSnapshot";
ALTER TABLE "new_BankBalanceSnapshot" RENAME TO "BankBalanceSnapshot";
CREATE INDEX "BankBalanceSnapshot_companyId_idx" ON "BankBalanceSnapshot"("companyId");
CREATE INDEX "BankBalanceSnapshot_bankId_idx" ON "BankBalanceSnapshot"("bankId");
CREATE INDEX "BankBalanceSnapshot_date_idx" ON "BankBalanceSnapshot"("date");
CREATE UNIQUE INDEX "BankBalanceSnapshot_bankId_date_key" ON "BankBalanceSnapshot"("bankId", "date");
CREATE TABLE "new_BankFacility" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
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
INSERT INTO "new_BankFacility" ("bankId", "createdAt", "endDate", "id", "interestRate", "note", "plafond", "startDate", "type", "updatedAt", "usedAmount") SELECT "bankId", "createdAt", "endDate", "id", "interestRate", "note", "plafond", "startDate", "type", "updatedAt", "usedAmount" FROM "BankFacility";
DROP TABLE "BankFacility";
ALTER TABLE "new_BankFacility" RENAME TO "BankFacility";
CREATE INDEX "BankFacility_companyId_idx" ON "BankFacility"("companyId");
CREATE INDEX "BankFacility_bankId_idx" ON "BankFacility"("bankId");
CREATE INDEX "BankFacility_type_idx" ON "BankFacility"("type");
CREATE TABLE "new_Counterparty" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Counterparty_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Counterparty" ("createdAt", "id", "name", "note", "type", "updatedAt") SELECT "createdAt", "id", "name", "note", "type", "updatedAt" FROM "Counterparty";
DROP TABLE "Counterparty";
ALTER TABLE "new_Counterparty" RENAME TO "Counterparty";
CREATE INDEX "Counterparty_companyId_idx" ON "Counterparty"("companyId");
CREATE INDEX "Counterparty_type_idx" ON "Counterparty"("type");
CREATE TABLE "new_FinancialSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "equity" DECIMAL NOT NULL,
    "ebitda" DECIMAL NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FinancialSnapshot_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_FinancialSnapshot" ("createdAt", "date", "ebitda", "equity", "id", "note", "updatedAt") SELECT "createdAt", "date", "ebitda", "equity", "id", "note", "updatedAt" FROM "FinancialSnapshot";
DROP TABLE "FinancialSnapshot";
ALTER TABLE "new_FinancialSnapshot" RENAME TO "FinancialSnapshot";
CREATE INDEX "FinancialSnapshot_companyId_idx" ON "FinancialSnapshot"("companyId");
CREATE UNIQUE INDEX "FinancialSnapshot_companyId_date_key" ON "FinancialSnapshot"("companyId", "date");
CREATE TABLE "new_LoanScheduleRow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "bankFacilityId" TEXT NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "outstandingPrincipal" DECIMAL NOT NULL,
    "principalAmount" DECIMAL NOT NULL,
    "interestAmount" DECIMAL NOT NULL,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "LoanScheduleRow_bankFacilityId_fkey" FOREIGN KEY ("bankFacilityId") REFERENCES "BankFacility" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_LoanScheduleRow" ("bankFacilityId", "createdAt", "dueDate", "id", "interestAmount", "outstandingPrincipal", "paid", "principalAmount", "updatedAt") SELECT "bankFacilityId", "createdAt", "dueDate", "id", "interestAmount", "outstandingPrincipal", "paid", "principalAmount", "updatedAt" FROM "LoanScheduleRow";
DROP TABLE "LoanScheduleRow";
ALTER TABLE "new_LoanScheduleRow" RENAME TO "LoanScheduleRow";
CREATE INDEX "LoanScheduleRow_companyId_idx" ON "LoanScheduleRow"("companyId");
CREATE INDEX "LoanScheduleRow_bankFacilityId_idx" ON "LoanScheduleRow"("bankFacilityId");
CREATE INDEX "LoanScheduleRow_dueDate_idx" ON "LoanScheduleRow"("dueDate");
CREATE TABLE "new_Payable" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "counterpartyId" TEXT NOT NULL,
    "amount" DECIMAL NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'aperto',
    "paidDate" DATETIME,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Payable_counterpartyId_fkey" FOREIGN KEY ("counterpartyId") REFERENCES "Counterparty" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Payable" ("amount", "counterpartyId", "createdAt", "dueDate", "id", "note", "paidDate", "status", "updatedAt") SELECT "amount", "counterpartyId", "createdAt", "dueDate", "id", "note", "paidDate", "status", "updatedAt" FROM "Payable";
DROP TABLE "Payable";
ALTER TABLE "new_Payable" RENAME TO "Payable";
CREATE INDEX "Payable_companyId_idx" ON "Payable"("companyId");
CREATE INDEX "Payable_counterpartyId_idx" ON "Payable"("counterpartyId");
CREATE INDEX "Payable_dueDate_idx" ON "Payable"("dueDate");
CREATE INDEX "Payable_status_idx" ON "Payable"("status");
CREATE TABLE "new_Receivable" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "counterpartyId" TEXT NOT NULL,
    "amount" DECIMAL NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "businessLine" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'aperto',
    "collectedDate" DATETIME,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Receivable_counterpartyId_fkey" FOREIGN KEY ("counterpartyId") REFERENCES "Counterparty" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Receivable" ("amount", "businessLine", "collectedDate", "counterpartyId", "createdAt", "dueDate", "id", "note", "status", "updatedAt") SELECT "amount", "businessLine", "collectedDate", "counterpartyId", "createdAt", "dueDate", "id", "note", "status", "updatedAt" FROM "Receivable";
DROP TABLE "Receivable";
ALTER TABLE "new_Receivable" RENAME TO "Receivable";
CREATE INDEX "Receivable_companyId_idx" ON "Receivable"("companyId");
CREATE INDEX "Receivable_counterpartyId_idx" ON "Receivable"("counterpartyId");
CREATE INDEX "Receivable_dueDate_idx" ON "Receivable"("dueDate");
CREATE INDEX "Receivable_status_idx" ON "Receivable"("status");
CREATE INDEX "Receivable_businessLine_idx" ON "Receivable"("businessLine");
CREATE TABLE "new_RecurringItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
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
    CONSTRAINT "RecurringItem_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RecurringItem_counterpartyId_fkey" FOREIGN KEY ("counterpartyId") REFERENCES "Counterparty" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_RecurringItem" ("active", "amount", "category", "counterpartyId", "createdAt", "description", "frequency", "id", "nextDueDate", "note", "type", "updatedAt") SELECT "active", "amount", "category", "counterpartyId", "createdAt", "description", "frequency", "id", "nextDueDate", "note", "type", "updatedAt" FROM "RecurringItem";
DROP TABLE "RecurringItem";
ALTER TABLE "new_RecurringItem" RENAME TO "RecurringItem";
CREATE INDEX "RecurringItem_companyId_idx" ON "RecurringItem"("companyId");
CREATE INDEX "RecurringItem_category_idx" ON "RecurringItem"("category");
CREATE INDEX "RecurringItem_counterpartyId_idx" ON "RecurringItem"("counterpartyId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
