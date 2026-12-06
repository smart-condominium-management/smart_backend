-- Smart Condominium Management System - manual constraints (schema v3.2)
-- Run AFTER `npx prisma migrate dev --name init`.
-- Prisma does not support partial unique indexes or CHECK constraints in schema.prisma.
--
-- Column names are camelCase because schema.prisma does not use @map on fields.
-- Identifiers are double-quoted so Postgres keeps the exact case.
-- Table names come from @@map (users, charges, payments, ledger_entries, equb_rounds, equbs).
--
-- Runs in one transaction: either every constraint is applied or none is.
-- Safe to re-run: each constraint/index is dropped with IF EXISTS before it is re-added.
-- If existing data violates a CHECK, ADD CONSTRAINT fails and nothing is applied.

BEGIN;

-- ------------------------------------------------------------
-- M1: uniqueness that ignores soft-deleted rows
-- (phoneNumber and email are no longer @unique in Prisma)
-- ------------------------------------------------------------

DROP INDEX IF EXISTS users_phone_active_unique;
CREATE UNIQUE INDEX users_phone_active_unique
  ON users ("phoneNumber")
  WHERE "deletedAt" IS NULL;

DROP INDEX IF EXISTS users_email_active_unique;
CREATE UNIQUE INDEX users_email_active_unique
  ON users ("email")
  WHERE "deletedAt" IS NULL AND "email" IS NOT NULL;

-- ------------------------------------------------------------
-- Charges — value integrity
-- ------------------------------------------------------------

ALTER TABLE charges DROP CONSTRAINT IF EXISTS charges_amount_positive;
ALTER TABLE charges ADD CONSTRAINT charges_amount_positive
  CHECK (amount > 0);

ALTER TABLE charges DROP CONSTRAINT IF EXISTS charges_paid_amount_valid;
ALTER TABLE charges ADD CONSTRAINT charges_paid_amount_valid
  CHECK ("paidAmount" >= 0 AND "paidAmount" <= amount);

-- Iddir dues must belong to a period and to an Iddir.
ALTER TABLE charges DROP CONSTRAINT IF EXISTS charges_iddir_due_requires_period;
ALTER TABLE charges ADD CONSTRAINT charges_iddir_due_requires_period
  CHECK (
    type <> 'IDDIR_DUE'
    OR ("period" IS NOT NULL AND "iddirId" IS NOT NULL)
  );

-- Equb contributions must belong to a round.
ALTER TABLE charges DROP CONSTRAINT IF EXISTS charges_equb_requires_round;
ALTER TABLE charges ADD CONSTRAINT charges_equb_requires_round
  CHECK (
    type <> 'EQUB_CONTRIBUTION'
    OR "equbRoundId" IS NOT NULL
  );

-- ------------------------------------------------------------
-- M3b: charge uniqueness that respects multiple Iddirs / Equbs
-- Replaces the removed @@unique([userId, type, period]) from schema.prisma.
-- Rationale: a resident may belong to two Iddirs and owe a January due in both.
-- ------------------------------------------------------------

-- IDDIR_DUE: one due per (user, period, iddir). Allows multiple Iddirs per month.
DROP INDEX IF EXISTS charges_iddir_due_unique;
CREATE UNIQUE INDEX charges_iddir_due_unique
  ON charges ("userId", "period", "iddirId")
  WHERE type = 'IDDIR_DUE';

-- GUARD_FEE / SERVICE_CHARGE / OTHER: one charge per (user, type, period).
-- period IS NOT NULL because one-off charges are allowed to repeat.
DROP INDEX IF EXISTS charges_simple_unique;
CREATE UNIQUE INDEX charges_simple_unique
  ON charges ("userId", "type", "period")
  WHERE type IN ('GUARD_FEE', 'SERVICE_CHARGE', 'OTHER')
    AND "period" IS NOT NULL;

-- EQUB_CONTRIBUTION: one contribution per (user, round). The round already identifies the period.
DROP INDEX IF EXISTS charges_equb_round_user_unique;
CREATE UNIQUE INDEX charges_equb_round_user_unique
  ON charges ("equbRoundId", "userId")
  WHERE "equbRoundId" IS NOT NULL;

-- ------------------------------------------------------------
-- Payments and ledger
-- ------------------------------------------------------------

ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_amount_positive;
ALTER TABLE payments ADD CONSTRAINT payments_amount_positive
  CHECK (amount > 0);

-- Each ledger row moves money on one side only. Zero-amount rows are rejected.
ALTER TABLE ledger_entries DROP CONSTRAINT IF EXISTS ledger_single_side;
ALTER TABLE ledger_entries ADD CONSTRAINT ledger_single_side
  CHECK (
    (debit > 0 AND credit = 0)
    OR (credit > 0 AND debit = 0)
  );

-- ------------------------------------------------------------
-- Equb
-- ------------------------------------------------------------

ALTER TABLE equbs DROP CONSTRAINT IF EXISTS equbs_cycle_days_positive;
ALTER TABLE equbs ADD CONSTRAINT equbs_cycle_days_positive
  CHECK ("cycleDays" > 0);

ALTER TABLE equbs DROP CONSTRAINT IF EXISTS equbs_member_limits;
ALTER TABLE equbs ADD CONSTRAINT equbs_member_limits
  CHECK ("minMembers" >= 2 AND "maxMembers" >= "minMembers");

ALTER TABLE equbs DROP CONSTRAINT IF EXISTS equbs_contribution_positive;
ALTER TABLE equbs ADD CONSTRAINT equbs_contribution_positive
  CHECK ("contributionAmount" > 0);

ALTER TABLE equb_rounds DROP CONSTRAINT IF EXISTS equb_rounds_number_positive;
ALTER TABLE equb_rounds ADD CONSTRAINT equb_rounds_number_positive
  CHECK ("roundNo" >= 1);

COMMIT;

-- ------------------------------------------------------------
-- Verification (run manually after COMMIT, or via prisma/verify.ts)
-- Expect 15 rows: 10 CHECK constraints + 5 partial unique indexes.
-- ------------------------------------------------------------
-- SELECT conname AS name FROM pg_constraint
--  WHERE conname IN ('charges_amount_positive','charges_paid_amount_valid',
--    'charges_iddir_due_requires_period','charges_equb_requires_round',
--    'payments_amount_positive','ledger_single_side','equbs_cycle_days_positive',
--    'equbs_member_limits','equbs_contribution_positive','equb_rounds_number_positive')
-- UNION ALL
-- SELECT indexname FROM pg_indexes
--  WHERE indexname IN ('users_phone_active_unique','users_email_active_unique',
--    'charges_iddir_due_unique','charges_simple_unique','charges_equb_round_user_unique');