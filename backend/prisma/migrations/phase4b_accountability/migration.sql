-- Phase 4B additive SQL. Apply once only to an approved backed-up Khidmat database.
-- Retain all existing simple FK constraints to avoid removing historic protections.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
-- Abort without alteration if existing cross-organization relationships are detected.
DO $$
BEGIN
 IF EXISTS(SELECT 1 FROM "Request" c JOIN "Beneficiary" p ON p.id=c."beneficiaryId" WHERE c."organizationId"<>p."organizationId")
 OR EXISTS(SELECT 1 FROM "Request" c JOIN "Location" p ON p.id=c."locationId" WHERE c."organizationId"<>p."organizationId")
 OR EXISTS(SELECT 1 FROM "Duplicate" c JOIN "Beneficiary" p ON p.id=c."beneficiaryId" WHERE c."organizationId"<>p."organizationId")
 OR EXISTS(SELECT 1 FROM "Duplicate" c JOIN "Beneficiary" p ON p.id=c."candidateId" WHERE c."organizationId"<>p."organizationId")
 OR EXISTS(SELECT 1 FROM "Demand" c JOIN "Location" p ON p.id=c."locationId" WHERE c."organizationId"<>p."organizationId")
 OR EXISTS(SELECT 1 FROM "Inventory" c JOIN "Location" p ON p.id=c."locationId" WHERE c."organizationId"<>p."organizationId")
 OR EXISTS(SELECT 1 FROM "Allocation" c JOIN "Request" p ON p.id=c."requestId" WHERE c."organizationId"<>p."organizationId")
 OR EXISTS(SELECT 1 FROM "Allocation" c JOIN "Inventory" p ON p.id=c."inventoryId" WHERE c."organizationId"<>p."organizationId")
 THEN RAISE EXCEPTION 'Existing relationship crosses an organization boundary; no migration applied'; END IF;
END $$;
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "sessionVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Request" ADD COLUMN     "decisionReason" TEXT;

-- AlterTable
ALTER TABLE "Duplicate" ADD COLUMN     "decisionReason" TEXT;

-- AlterTable
ALTER TABLE "Allocation" ADD COLUMN     "tokenExpiresAt" TIMESTAMP(3),
ADD COLUMN "tokenNonce" TEXT;

-- AlterTable
ALTER TABLE "Audit" ADD COLUMN     "actorName" TEXT,
ADD COLUMN     "actorRole" TEXT,
ADD COLUMN     "detail" TEXT,
ADD COLUMN     "nextStatus" TEXT,
ADD COLUMN     "previousStatus" TEXT,
ADD COLUMN     "reason" TEXT;

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "inventoryId" TEXT NOT NULL,
    "allocationId" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "quantityDelta" INTEGER NOT NULL,
    "quantityBefore" INTEGER NOT NULL,
    "quantityAfter" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_allocationId_key" ON "StockMovement"("allocationId");

-- CreateIndex
CREATE INDEX "StockMovement_organizationId_createdAt_idx" ON "StockMovement"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovement_organizationId_inventoryId_createdAt_idx" ON "StockMovement"("organizationId", "inventoryId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_organizationId_allocationId_key" ON "StockMovement"("organizationId", "allocationId");

-- CreateIndex
CREATE UNIQUE INDEX "Location_organizationId_id_key" ON "Location"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Beneficiary_organizationId_id_key" ON "Beneficiary"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Request_organizationId_id_key" ON "Request"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Inventory_organizationId_id_key" ON "Inventory"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Allocation_organizationId_id_key" ON "Allocation"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Allocation_organizationId_requestId_key" ON "Allocation"("organizationId", "requestId");

-- CreateIndex
CREATE INDEX "Audit_organizationId_createdAt_idx" ON "Audit"("organizationId", "createdAt");

-- AddForeignKey
ALTER TABLE "Request" ADD CONSTRAINT "Request_organizationId_beneficiaryId_fkey" FOREIGN KEY ("organizationId", "beneficiaryId") REFERENCES "Beneficiary"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Request" ADD CONSTRAINT "Request_organizationId_locationId_fkey" FOREIGN KEY ("organizationId", "locationId") REFERENCES "Location"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Duplicate" ADD CONSTRAINT "Duplicate_organizationId_beneficiaryId_fkey" FOREIGN KEY ("organizationId", "beneficiaryId") REFERENCES "Beneficiary"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Duplicate" ADD CONSTRAINT "Duplicate_organizationId_candidateId_fkey" FOREIGN KEY ("organizationId", "candidateId") REFERENCES "Beneficiary"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Demand" ADD CONSTRAINT "Demand_organizationId_locationId_fkey" FOREIGN KEY ("organizationId", "locationId") REFERENCES "Location"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inventory" ADD CONSTRAINT "Inventory_organizationId_locationId_fkey" FOREIGN KEY ("organizationId", "locationId") REFERENCES "Location"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_organizationId_requestId_fkey" FOREIGN KEY ("organizationId", "requestId") REFERENCES "Request"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_organizationId_inventoryId_fkey" FOREIGN KEY ("organizationId", "inventoryId") REFERENCES "Inventory"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_organizationId_inventoryId_fkey" FOREIGN KEY ("organizationId", "inventoryId") REFERENCES "Inventory"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_organizationId_allocationId_fkey" FOREIGN KEY ("organizationId", "allocationId") REFERENCES "Allocation"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- New ledger records describe only reservations created after this release; no fabricated backfill.
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_reservation_arithmetic_check" CHECK (
 "kind"='RESERVATION' AND "quantityDelta"<0 AND "quantityBefore">=0 AND "quantityAfter">=0
 AND "quantityBefore"+"quantityDelta"="quantityAfter"
);
COMMIT;
