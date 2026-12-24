-- Phase 5 additive finance subledger; apply once to approved isolated Phase 4B copy.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='120s';
-- CreateTable
CREATE TABLE "FinanceFund" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "purpose" TEXT,
    "postingVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinanceFund_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceDonor" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'INDIVIDUAL',
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceDonor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceCampaign" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "fundId" TEXT NOT NULL,
    "locationId" TEXT,
    "targetAmount" DECIMAL(18,2) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinanceCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceEntry" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "fundId" TEXT NOT NULL,
    "donorId" TEXT,
    "campaignId" TEXT,
    "locationId" TEXT,
    "kind" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "amount" DECIMAL(18,2),
    "quantity" INTEGER,
    "itemDescription" TEXT,
    "description" TEXT NOT NULL,
    "purpose" TEXT,
    "reference" TEXT NOT NULL,
    "externalReference" TEXT,
    "actor" TEXT NOT NULL,
    "postedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestKey" TEXT,
    "requestFingerprint" TEXT,
    "reversalOfId" TEXT,

    CONSTRAINT "FinanceEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FinanceFund_organizationId_id_key" ON "FinanceFund"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceFund_organizationId_category_key" ON "FinanceFund"("organizationId", "category");

-- CreateIndex
CREATE INDEX "FinanceDonor_organizationId_name_idx" ON "FinanceDonor"("organizationId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceDonor_organizationId_id_key" ON "FinanceDonor"("organizationId", "id");

-- CreateIndex
CREATE INDEX "FinanceCampaign_organizationId_active_idx" ON "FinanceCampaign"("organizationId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceCampaign_organizationId_id_key" ON "FinanceCampaign"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceEntry_reference_key" ON "FinanceEntry"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceEntry_reversalOfId_key" ON "FinanceEntry"("reversalOfId");

-- CreateIndex
CREATE INDEX "FinanceEntry_organizationId_postedAt_idx" ON "FinanceEntry"("organizationId", "postedAt");

-- CreateIndex
CREATE INDEX "FinanceEntry_organizationId_fundId_channel_idx" ON "FinanceEntry"("organizationId", "fundId", "channel");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceEntry_organizationId_id_key" ON "FinanceEntry"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceEntry_organizationId_reversalOfId_key" ON "FinanceEntry"("organizationId", "reversalOfId");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceEntry_organizationId_requestKey_key" ON "FinanceEntry"("organizationId", "requestKey");

-- AddForeignKey
ALTER TABLE "FinanceCampaign" ADD CONSTRAINT "FinanceCampaign_organizationId_fundId_fkey" FOREIGN KEY ("organizationId", "fundId") REFERENCES "FinanceFund"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceCampaign" ADD CONSTRAINT "FinanceCampaign_organizationId_locationId_fkey" FOREIGN KEY ("organizationId", "locationId") REFERENCES "Location"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceEntry" ADD CONSTRAINT "FinanceEntry_organizationId_fundId_fkey" FOREIGN KEY ("organizationId", "fundId") REFERENCES "FinanceFund"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceEntry" ADD CONSTRAINT "FinanceEntry_organizationId_donorId_fkey" FOREIGN KEY ("organizationId", "donorId") REFERENCES "FinanceDonor"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceEntry" ADD CONSTRAINT "FinanceEntry_organizationId_campaignId_fkey" FOREIGN KEY ("organizationId", "campaignId") REFERENCES "FinanceCampaign"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceEntry" ADD CONSTRAINT "FinanceEntry_organizationId_locationId_fkey" FOREIGN KEY ("organizationId", "locationId") REFERENCES "Location"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceEntry" ADD CONSTRAINT "FinanceEntry_organizationId_reversalOfId_fkey" FOREIGN KEY ("organizationId", "reversalOfId") REFERENCES "FinanceEntry"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "FinanceFund" ADD CONSTRAINT "finance_fund_category" CHECK ("category" IN ('FOOD','RATION','MEDICAL','GENERAL','RESTRICTED') AND ("category"<>'RESTRICTED' OR length(trim("purpose"))>0 AND "purpose" IS NOT NULL));
ALTER TABLE "FinanceDonor" ADD CONSTRAINT "finance_donor_type" CHECK ("type" IN ('INDIVIDUAL','CORPORATE'));
ALTER TABLE "FinanceCampaign" ADD CONSTRAINT "finance_campaign_target" CHECK ("targetAmount">=0);
ALTER TABLE "FinanceEntry" ADD CONSTRAINT "finance_entry_valid" CHECK (
  "kind" IN ('DONATION','EXPENSE','REVERSAL') AND "direction" IN ('CREDIT','DEBIT') AND "channel" IN ('CASH','BANK','IN_KIND')
  AND (("channel"='IN_KIND' AND "amount" IS NULL AND "quantity" IS NOT NULL AND "quantity">0 AND "itemDescription" IS NOT NULL AND length(trim("itemDescription"))>0)
       OR ("channel" IN ('CASH','BANK') AND "amount" IS NOT NULL AND "amount">0 AND "quantity" IS NULL AND "itemDescription" IS NULL))
  AND (("kind"='DONATION' AND "direction"='CREDIT' AND "reversalOfId" IS NULL)
       OR ("kind"='EXPENSE' AND "direction"='DEBIT' AND "channel"<>'IN_KIND' AND "donorId" IS NULL AND "reversalOfId" IS NULL)
       OR ("kind"='REVERSAL' AND "reversalOfId" IS NOT NULL))
  AND length(trim("description"))>0
  AND (("requestKey" IS NULL AND "requestFingerprint" IS NULL) OR ("requestKey" IS NOT NULL AND "requestFingerprint" IS NOT NULL))
);
CREATE FUNCTION finance_entry_no_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Posted finance ledger is append-only; post a reversal instead' USING ERRCODE='23514';
END $$;
CREATE TRIGGER finance_entry_no_update_delete BEFORE UPDATE OR DELETE ON "FinanceEntry" FOR EACH ROW EXECUTE FUNCTION finance_entry_no_mutation();
CREATE TRIGGER finance_entry_no_truncate BEFORE TRUNCATE ON "FinanceEntry" FOR EACH STATEMENT EXECUTE FUNCTION finance_entry_no_mutation();
CREATE FUNCTION finance_entry_verify() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE f "FinanceFund"%ROWTYPE; c "FinanceCampaign"%ROWTYPE; original "FinanceEntry"%ROWTYPE; available numeric;
BEGIN
 -- Serialize ALL writes to a fund; conflicting repeatable-read/serializable tx aborts.
 UPDATE "FinanceFund" SET "postingVersion"="postingVersion"+1 WHERE id=NEW."fundId" AND "organizationId"=NEW."organizationId" RETURNING * INTO f;
 IF NOT FOUND THEN RAISE EXCEPTION 'Fund unavailable' USING ERRCODE='23514'; END IF;
 IF f.category='RESTRICTED' AND NEW.purpose IS DISTINCT FROM f.purpose THEN RAISE EXCEPTION 'Restricted purpose mismatch' USING ERRCODE='23514'; END IF;
 IF NEW."campaignId" IS NOT NULL THEN
  -- Take a real row-version lock, serializing first posting against scope changes.
  UPDATE "FinanceCampaign" SET active=active WHERE id=NEW."campaignId" AND "organizationId"=NEW."organizationId" RETURNING * INTO c;
  IF NOT FOUND OR c."fundId"<>NEW."fundId" OR (c."locationId" IS NOT NULL AND c."locationId" IS DISTINCT FROM NEW."locationId") THEN RAISE EXCEPTION 'Campaign scope mismatch' USING ERRCODE='23514'; END IF;
 END IF;
 IF NEW.kind='REVERSAL' THEN
  SELECT * INTO original FROM "FinanceEntry" WHERE id=NEW."reversalOfId" AND "organizationId"=NEW."organizationId";
  IF NOT FOUND OR original.kind='REVERSAL' OR original.direction=NEW.direction OR original."fundId"<>NEW."fundId" OR original.channel<>NEW.channel
   OR original.amount IS DISTINCT FROM NEW.amount OR original.quantity IS DISTINCT FROM NEW.quantity OR original."itemDescription" IS DISTINCT FROM NEW."itemDescription"
   OR original."donorId" IS DISTINCT FROM NEW."donorId" OR original."campaignId" IS DISTINCT FROM NEW."campaignId" OR original."locationId" IS DISTINCT FROM NEW."locationId" OR original.purpose IS DISTINCT FROM NEW.purpose OR original."externalReference" IS DISTINCT FROM NEW."externalReference"
  THEN RAISE EXCEPTION 'Invalid reversal of posted entry' USING ERRCODE='23514'; END IF;
 END IF;
 IF NEW.channel<>'IN_KIND' AND NEW.direction='DEBIT' THEN
  SELECT COALESCE(sum(CASE WHEN direction='CREDIT' THEN amount ELSE -amount END),0) INTO available FROM "FinanceEntry"
   WHERE "organizationId"=NEW."organizationId" AND "fundId"=NEW."fundId" AND channel=NEW.channel;
  IF available<NEW.amount THEN RAISE EXCEPTION 'Insufficient fund/channel balance' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER finance_entry_validate_insert BEFORE INSERT ON "FinanceEntry" FOR EACH ROW EXECUTE FUNCTION finance_entry_verify();
CREATE FUNCTION finance_fund_protect_definition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (NEW.category,NEW.name,NEW.purpose,NEW."organizationId") IS DISTINCT FROM (OLD.category,OLD.name,OLD.purpose,OLD."organizationId")
 AND EXISTS(SELECT 1 FROM "FinanceEntry" WHERE "fundId"=OLD.id AND "organizationId"=OLD."organizationId")
 THEN RAISE EXCEPTION 'Posted fund definition is immutable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER finance_fund_definition_immutable BEFORE UPDATE ON "FinanceFund" FOR EACH ROW EXECUTE FUNCTION finance_fund_protect_definition();
CREATE FUNCTION finance_campaign_protect_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (NEW.id,NEW."organizationId",NEW."fundId",NEW."locationId") IS DISTINCT FROM (OLD.id,OLD."organizationId",OLD."fundId",OLD."locationId")
 AND EXISTS(SELECT 1 FROM "FinanceEntry" WHERE "campaignId"=OLD.id AND "organizationId"=OLD."organizationId")
 THEN RAISE EXCEPTION 'Posted campaign attribution is immutable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER finance_campaign_scope_immutable BEFORE UPDATE ON "FinanceCampaign" FOR EACH ROW EXECUTE FUNCTION finance_campaign_protect_scope();
COMMIT;
