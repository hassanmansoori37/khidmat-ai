# Phase 4B additive accountability and tenant relationship migration

**Never execute against the working hackathon database without a separately approved backup and upgrade.** The SQL is an additive, one-time transaction for a baseline Phase 3 schema. It has no destructive reset, DROP, data rewrite, fabricated historical ledger or credential values. Auth and nonce columns are additive defaults/nullables. Historical decision reasons and audit actor snapshots remain NULL. Historical allocations remain intact and have no invented stock movement.

## Application
1. In an isolated approved copy of the existing database, record row counts and representative known fictional balances (not secrets) and create an independently restorable backup. Confirm the URL points only to this copy. Stop writers during the migration to prevent race/new schema partial use.
2. Use the authorized schema-owner connection to execute migration.sql with fail-on-error, e.g. PostgreSQL psql -X -v ON_ERROR_STOP=1 -f migration.sql (credentials supplied securely, not pasted into logs). This is a one-off SQL upgrade from the old schema, not a Prisma migration-history baseline; do not use migrate reset, force-reset or accept-data-loss. A fresh disposable DB may use Prisma db push from the new schema, but that alone does not install the custom reservation arithmetic CHECK.
3. Existing cross-organization relationships trigger a deliberate exception and the entire transaction rolls back. Resolve data inconsistencies only with separate reviewed instructions; never silently assign an organization or delete rows. Lock/statement timeouts also abort rather than forcing concurrent changes.
4. Keep original simple FK constraints as well as new composite FK constraints; future Prisma diff may report redundant legacy FKs. Do not apply an automatically generated destructive drift correction. Verify the added composite relationship constraints, stock arithmetic CHECK and unique stock movement per allocation.
5. Regenerate Prisma client and compile the new source before opening writers. Use restricted runtime role after schema application. Audit decisions record reason (if supplied), before/after status and actor snapshot in the same transaction; inventory reservation records exact before, after and negative delta in the same allocation transaction. Redemption never deducts stock again. This ledger is prospective only, not a reconstruction or full inventory accounting platform.
6. Reconcile known fixture counts/financial or stock values, test new decision and allocation, attempt oversubscription and duplicate allocation, validate rollback and cross-organization rejection, and test QR compatibility. If failure occurs, retain the working application and DB backup. Do not drop columns/tables to downgrade; restore the backup into a separate database instead after explicit approval.

## Verified in disposable real PostgreSQL 18.7
Starting from the prior Prisma schema and synthetic records:
- preflight rejected a legacy cross-org relationship; entire transaction rolled back and new column was absent;
- clean baseline SQL applied; historical request and audit preserved, new optional fields null;
- new ledger empty (no false backfill);
- database composite FK blocked cross-org request/location insertion while old simple FK remained;
- reservation arithmetic CHECK blocked incorrect balance; allocation uniqueness blocked second movement.

The dedicated loopback test instance was stopped. Independent helper patch compiled with Prisma 6.19 and 21/21 backend tests passed (15 baseline plus 6 new). Final integrated auth/QR/API and migration on a real user's original database were not performed by this test. The migration does not implement PostgreSQL RLS or physical per-organization database isolation; application-scoped authorization remains required.
