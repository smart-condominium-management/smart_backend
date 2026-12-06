import { PrismaClient, Role, UserStatus, Language, CondoStatus } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();
const SALT = 10;

// Prisma cannot upsert on phoneNumber/email because they use partial unique
// indexes (M1) that Prisma doesn't see. This helper does find-or-create safely.
async function findOrCreateUser(phoneNumber: string, data: Parameters<typeof prisma.user.create>[0]["data"]) {
  const existing = await prisma.user.findFirst({ where: { phoneNumber } });
  if (existing) return existing;
  return prisma.user.create({ data });
}

async function main() {
  console.log("🌱 Seeding...");

  // ---------------------------------------------------------------- SYSTEM user
  const systemUser = await findOrCreateUser("+251000000000", {
    fullName: "SYSTEM",
    phoneNumber: "+251000000000",
    passwordHash: "!",
    mustChangePassword: false,
    roles: [Role.SUPER_ADMIN],
    status: UserStatus.ACTIVE,
    preferredLanguage: Language.EN,
  });
  console.log("  ✅ SYSTEM user:", systemUser.id);

  // ---------------------------------------------------------------- Super Admin
  const superAdmin = await findOrCreateUser("+251911000001", {
    fullName: "Super Admin",
    phoneNumber: "+251911000001",
    passwordHash: await bcrypt.hash("Admin123!", SALT),
    mustChangePassword: false,
    roles: [Role.SUPER_ADMIN],
    status: UserStatus.ACTIVE,
    preferredLanguage: Language.EN,
  });
  console.log("  ✅ Super Admin:", superAdmin.id);

  // ---------------------------------------------------------------- Condos
  const ayat = await prisma.condo.upsert({
    where: { code: "CND-AYT-4821" },
    update: {},
    create: {
      code: "CND-AYT-4821",
      name: "Ayat Condominium",
      city: "Addis Ababa",
      subCity: "Yeka",
      woreda: "05",
      kebele: "12",
      address: "Ayat Real Estate",
      gpsCoordinates: { lat: 9.0, lng: 38.8 },
      treasuryBankName: "CBE",
      treasuryAccountNumber: "1000123456789",
      treasuryAccountName: "Ayat Condominium Treasury",
      status: CondoStatus.ACTIVE,
      createdById: superAdmin.id,
    },
  });

  const summit = await prisma.condo.upsert({
    where: { code: "CND-SMT-7700" },
    update: {},
    create: {
      code: "CND-SMT-7700",
      name: "Summit Condominium",
      city: "Addis Ababa",
      subCity: "Bole",
      woreda: "03",
      kebele: "08",
      address: "Summit Residential Area",
      treasuryBankName: "CBE",
      treasuryAccountNumber: "1000987654321",
      treasuryAccountName: "Summit Condominium Treasury",
      status: CondoStatus.ACTIVE,
      createdById: superAdmin.id,
    },
  });
  console.log("  ✅ Condos: Ayat + Summit");

  // ---------------------------------------------------------------- Condo Admins
  const ayatAdmin = await findOrCreateUser("+251911000010", {
    fullName: "Ayat Admin",
    phoneNumber: "+251911000010",
    passwordHash: await bcrypt.hash("Admin123!", SALT),
    mustChangePassword: false,
    roles: [Role.CONDO_ADMIN],
    status: UserStatus.ACTIVE,
    preferredLanguage: Language.EN,
    condoId: ayat.id,
  });

  const summitAdmin = await findOrCreateUser("+251911000020", {
    fullName: "Summit Admin",
    phoneNumber: "+251911000020",
    passwordHash: await bcrypt.hash("Admin123!", SALT),
    mustChangePassword: false,
    roles: [Role.CONDO_ADMIN],
    status: UserStatus.ACTIVE,
    preferredLanguage: Language.EN,
    condoId: summit.id,
  });
  console.log("  ✅ Condo Admins:", ayatAdmin.id, summitAdmin.id);

  // ---------------------------------------------------------------- Blocks and Units
  const ayatBlockA = await prisma.block.upsert({
    where: { condoId_name: { condoId: ayat.id, name: "Block A" } },
    update: {},
    create: { condoId: ayat.id, name: "Block A", floors: 5 },
  });

  const ayatUnit101 = await prisma.unit.upsert({
    where: { blockId_unitNo: { blockId: ayatBlockA.id, unitNo: "101" } },
    update: {},
    create: { condoId: ayat.id, blockId: ayatBlockA.id, floorNo: 1, unitNo: "101" },
  });

  const ayatUnit102 = await prisma.unit.upsert({
    where: { blockId_unitNo: { blockId: ayatBlockA.id, unitNo: "102" } },
    update: {},
    create: { condoId: ayat.id, blockId: ayatBlockA.id, floorNo: 1, unitNo: "102" },
  });

  const summitBlockA = await prisma.block.upsert({
    where: { condoId_name: { condoId: summit.id, name: "Block A" } },
    update: {},
    create: { condoId: summit.id, name: "Block A", floors: 3 },
  });

  const summitUnit101 = await prisma.unit.upsert({
    where: { blockId_unitNo: { blockId: summitBlockA.id, unitNo: "101" } },
    update: {},
    create: { condoId: summit.id, blockId: summitBlockA.id, floorNo: 1, unitNo: "101" },
  });
  console.log("  ✅ Blocks and Units");

  // ---------------------------------------------------------------- Residents
  const ayatResident1 = await findOrCreateUser("+251911000101", {
    fullName: "Ayat Resident One",
    phoneNumber: "+251911000101",
    passwordHash: await bcrypt.hash("Resident123!", SALT),
    mustChangePassword: false,
    roles: [Role.RESIDENT],
    status: UserStatus.ACTIVE,
    preferredLanguage: Language.AM,
    condoId: ayat.id,
    unitId: ayatUnit101.id,
    verifiedAt: new Date(),
    verifiedById: superAdmin.id,
  });

  await findOrCreateUser("+251911000102", {
    fullName: "Ayat Resident Two",
    phoneNumber: "+251911000102",
    passwordHash: await bcrypt.hash("Resident123!", SALT),
    mustChangePassword: false,
    roles: [Role.RESIDENT],
    status: UserStatus.PENDING_ACTIVATION,
    preferredLanguage: Language.AM,
    condoId: ayat.id,
    unitId: ayatUnit102.id,
  });

  const summitResident1 = await findOrCreateUser("+251911000201", {
    fullName: "Summit Resident One",
    phoneNumber: "+251911000201",
    passwordHash: await bcrypt.hash("Resident123!", SALT),
    mustChangePassword: false,
    roles: [Role.RESIDENT],
    status: UserStatus.ACTIVE,
    preferredLanguage: Language.OM,
    condoId: summit.id,
    unitId: summitUnit101.id,
    verifiedAt: new Date(),
    verifiedById: superAdmin.id,
  });
  console.log("  ✅ Residents (1 active + 1 pending for Ayat, 1 active for Summit)");

  // ---------------------------------------------------------------- One open charge per active Ayat resident
  await prisma.charge.createMany({
    data: [
      {
        condoId: ayat.id,
        userId: ayatResident1.id,
        type: "GUARD_FEE",
        period: "2027-01",
        dueDate: new Date("2027-01-31T00:00:00.000Z"),
        amount: "500.00",
        status: "OPEN",
      },
      {
        condoId: ayat.id,
        userId: ayatResident1.id,
        type: "SERVICE_CHARGE",
        period: "2027-01",
        dueDate: new Date("2027-01-31T00:00:00.000Z"),
        amount: "1000.00",
        status: "OPEN",
      },
      {
        condoId: summit.id,
        userId: summitResident1.id,
        type: "GUARD_FEE",
        period: "2027-01",
        dueDate: new Date("2027-01-31T00:00:00.000Z"),
        amount: "500.00",
        status: "OPEN",
      },
    ],
    skipDuplicates: true,
  });
  console.log("  ✅ Charges");

  console.log("\n🎉 Seed complete.\n");
  console.log("Test accounts:");
  console.log("  Super Admin:       +251911000001 / Admin123!");
  console.log("  Ayat Condo Admin:  +251911000010 / Admin123!");
  console.log("  Summit Admin:      +251911000020 / Admin123!");
  console.log("  Ayat Resident 1:   +251911000101 / Resident123!");
  console.log("  Ayat Resident 2:   +251911000102 / Resident123!  (PENDING_ACTIVATION)");
  console.log("  Summit Resident 1: +251911000201 / Resident123!");
  console.log("\nCondo codes:");
  console.log("  Ayat:   CND-AYT-4821");
  console.log("  Summit: CND-SMT-7700\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });