// apps/api/prisma/verify.ts
// Verifies that all manual constraints and partial unique indexes were applied
// by prisma/manual_constraints.sql. Run with:
//   npx tsx prisma/verify.ts
// Exits 0 if all 15 are present, 1 otherwise.

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const EXPECTED_CONSTRAINTS = [
  "charges_amount_positive",
  "charges_paid_amount_valid",
  "charges_iddir_due_requires_period",
  "charges_equb_requires_round",
  "payments_amount_positive",
  "ledger_single_side",
  "equbs_cycle_days_positive",
  "equbs_member_limits",
  "equbs_contribution_positive",
  "equb_rounds_number_positive",
];

const EXPECTED_INDEXES = [
  "users_phone_active_unique",
  "users_email_active_unique",
  "charges_iddir_due_unique",
  "charges_simple_unique",
  "charges_equb_round_user_unique",
];

async function main() {
  console.log("🔍 Verifying manual constraints and indexes...\n");

  const constraintRows = await prisma.$queryRawUnsafe<{ conname: string }[]>(
    `SELECT conname FROM pg_constraint WHERE conname = ANY($1::text[])`,
    EXPECTED_CONSTRAINTS
  );

  const indexRows = await prisma.$queryRawUnsafe<{ indexname: string }[]>(
    `SELECT indexname FROM pg_indexes WHERE indexname = ANY($1::text[])`,
    EXPECTED_INDEXES
  );

  const foundConstraints = new Set(constraintRows.map((r) => r.conname));
  const foundIndexes = new Set(indexRows.map((r) => r.indexname));

  let missing = 0;

  console.log("CHECK constraints:");
  for (const name of EXPECTED_CONSTRAINTS) {
    if (foundConstraints.has(name)) {
      console.log(`  ✅ ${name}`);
    } else {
      console.log(`  ❌ MISSING: ${name}`);
      missing++;
    }
  }

  console.log("\nPartial unique indexes:");
  for (const name of EXPECTED_INDEXES) {
    if (foundIndexes.has(name)) {
      console.log(`  ✅ ${name}`);
    } else {
      console.log(`  ❌ MISSING: ${name}`);
      missing++;
    }
  }

  const total = EXPECTED_CONSTRAINTS.length + EXPECTED_INDEXES.length;
  const found = foundConstraints.size + foundIndexes.size;

  console.log(`\nResult: ${found}/${total} present.`);

  if (missing > 0) {
    console.error(`\n❌ ${missing} item(s) missing. Did you run manual_constraints.sql?`);
    console.error("   Run: Get-Content prisma\\manual_constraints.sql | npx prisma db execute --stdin --schema=prisma/schema.prisma");
    process.exitCode = 1;
  } else {
    console.log("\n🎉 All constraints and indexes present. STEP 1 verified.");
  }
}

main()
  .catch((e) => {
    console.error("❌ verify.ts failed:", e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });