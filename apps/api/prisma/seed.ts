import { PrismaClient, Role, UserStatus, Language, CondoStatus } from "@prisma/client";
import bcrypt from "bcrypt";
import crypto from "crypto";

const prisma = new PrismaClient();
const SALT = 10;

async function findOrCreateUser(phoneNumber: string, data: Parameters<typeof prisma.user.create>[0]["data"]) {
  const existing = await prisma.user.findFirst({ where: { phoneNumber } });
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        fullName: (data as any).fullName ?? existing.fullName,
        roles: (data as any).roles ?? existing.roles,
        status: (data as any).status ?? existing.status,
        condoId: (data as any).condoId ?? existing.condoId,
        unitId: (data as any).unitId ?? existing.unitId,
        passwordHash: (data as any).passwordHash ?? existing.passwordHash,
        mustChangePassword: (data as any).mustChangePassword ?? existing.mustChangePassword,
        preferredLanguage: (data as any).preferredLanguage ?? existing.preferredLanguage,
        verifiedAt: (data as any).verifiedAt ?? existing.verifiedAt,
        verifiedById: (data as any).verifiedById ?? existing.verifiedById,
      },
    });
  }
  return prisma.user.create({ data });
}
// UUID v4-shaped deterministic ID (idempotent across seed runs)
function deterministicUuid(name: string): string {
  const hash = crypto.createHash("sha256").update(name).digest("hex");
  const p1 = hash.slice(0, 8);
  const p2 = hash.slice(8, 12);
  const p3 = "4" + hash.slice(13, 16);
  const v = ((parseInt(hash.slice(16, 18), 16) & 0x3f) | 0x80).toString(16).padStart(2, "0");
  const p4 = v + hash.slice(18, 20);
  const p5 = hash.slice(20, 32);
  return `${p1}-${p2}-${p3}-${p4}-${p5}`;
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
  const ayatBlockB = await prisma.block.upsert({
    where: { condoId_name: { condoId: ayat.id, name: "Block B" } },
    update: {},
    create: { condoId: ayat.id, name: "Block B", floors: 3 },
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
  const ayatUnit103 = await prisma.unit.upsert({
    where: { blockId_unitNo: { blockId: ayatBlockA.id, unitNo: "103" } },
    update: {},
    create: { condoId: ayat.id, blockId: ayatBlockA.id, floorNo: 1, unitNo: "103" },
  });
  const ayatUnit201 = await prisma.unit.upsert({
    where: { blockId_unitNo: { blockId: ayatBlockB.id, unitNo: "201" } },
    update: {},
    create: { condoId: ayat.id, blockId: ayatBlockB.id, floorNo: 2, unitNo: "201" },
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
    verifiedById: ayatAdmin.id,
  });

  const ayatResident2 = await findOrCreateUser("+251911000102", {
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

  const ayatResident3 = await findOrCreateUser("+251911000103", {
    fullName: "Ayat Resident Three",
    phoneNumber: "+251911000103",
    passwordHash: await bcrypt.hash("Resident123!", SALT),
    mustChangePassword: false,
    roles: [Role.RESIDENT],
    status: UserStatus.PENDING_ACTIVATION,
    preferredLanguage: Language.OM,
    condoId: ayat.id,
    unitId: ayatUnit103.id,
  });

  const ayatResident4 = await findOrCreateUser("+251911000104", {
    fullName: "Ayat Resident Four",
    phoneNumber: "+251911000104",
    passwordHash: await bcrypt.hash("Resident123!", SALT),
    mustChangePassword: false,
    roles: [Role.RESIDENT],
    status: UserStatus.ACTIVE,
    preferredLanguage: Language.EN,
    condoId: ayat.id,
    unitId: ayatUnit201.id,
    verifiedAt: new Date(),
    verifiedById: ayatAdmin.id,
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
    verifiedById: summitAdmin.id,
  });
  console.log("  ✅ Residents");

  // ---------------------------------------------------------------- Open charges
  await prisma.charge.createMany({
    data: [
      { condoId: ayat.id, userId: ayatResident1.id, type: "GUARD_FEE", period: "2027-01", dueDate: new Date("2027-01-31T00:00:00.000Z"), amount: "500.00", status: "OPEN" },
      { condoId: ayat.id, userId: ayatResident1.id, type: "SERVICE_CHARGE", period: "2027-01", dueDate: new Date("2027-01-31T00:00:00.000Z"), amount: "1000.00", status: "OPEN" },
      { condoId: ayat.id, userId: ayatResident4.id, type: "GUARD_FEE", period: "2027-01", dueDate: new Date("2027-01-31T00:00:00.000Z"), amount: "500.00", status: "OPEN" },
      { condoId: summit.id, userId: summitResident1.id, type: "GUARD_FEE", period: "2027-01", dueDate: new Date("2027-01-31T00:00:00.000Z"), amount: "500.00", status: "OPEN" },
    ],
    skipDuplicates: true,
  });
  console.log("  ✅ Charges");

  // ---------------------------------------------------------------- Pending payments
  const paymentSeeds = [
    { userId: ayatResident1.id, condoId: ayat.id, reference: "FT26330ABC12", amount: "1500.00", method: "CBE" as const },
    { userId: ayatResident4.id, condoId: ayat.id, reference: "FT26330ABC99", amount: "500.00", method: "TELEBIRR" as const },
    { userId: summitResident1.id, condoId: summit.id, reference: "FT26330SUM01", amount: "500.00", method: "CBE" as const },
  ];
  for (const p of paymentSeeds) {
    const existing = await prisma.payment.findFirst({ where: { referenceNumber: p.reference } });
    if (!existing) {
      await prisma.payment.create({
        data: {
          condoId: p.condoId,
          userId: p.userId,
          amount: p.amount,
          method: p.method,
          referenceNumber: p.reference,
          status: "PENDING",
          provider: "MANUAL",
        },
      });
    }
  }
  console.log("  ✅ Pending payments");

  // ---------------------------------------------------------------- Iddir (deterministic UUID)
  const IDDIR_ID = deterministicUuid("smart-condo-iddir-ayat-v1");
  const iddir = await prisma.iddir.upsert({
    where: { id: IDDIR_ID },
    update: {},
    create: {
      id: IDDIR_ID,
      condoId: ayat.id,
      createdById: ayatAdmin.id,
      leaderId: ayatAdmin.id,
      name: "Ayat Mutual Aid",
      description: "Community mutual aid for emergencies and funerals",
      monthlyContribution: "100.00",
      status: "ACTIVE",
    },
  });

  await prisma.iddirMember.createMany({
    data: [
      { condoId: ayat.id, iddirId: iddir.id, userId: ayatResident1.id, status: "APPROVED", joinedAt: new Date(), decidedById: ayatAdmin.id, decidedAt: new Date() },
      { condoId: ayat.id, iddirId: iddir.id, userId: ayatResident4.id, status: "APPROVED", joinedAt: new Date(), decidedById: ayatAdmin.id, decidedAt: new Date() },
    ],
    skipDuplicates: true,
  });

  const claim = await prisma.iddirClaim.findFirst({ where: { iddirId: iddir.id, reason: "Funeral support" } });
  if (!claim) {
    await prisma.iddirClaim.create({
      data: {
        condoId: ayat.id,
        iddirId: iddir.id,
        claimantId: ayatResident1.id,
        type: "FUNERAL",
        reason: "Funeral support",
        description: "Support for family funeral costs",
        amountRequested: "2000.00",
        status: "SUBMITTED",
      },
    });
  }
  console.log("  ✅ Iddir + pending claim");

  // ---------------------------------------------------------------- Equb (deterministic UUID)
  const EQUB_ID = deterministicUuid("smart-condo-equb-ayat-v1");

 const equb = await prisma.equb.upsert({
  where: { id: EQUB_ID },
  update: {},
  create: {
    id: EQUB_ID,
    condoId: ayat.id,
    createdById: ayatAdmin.id,
    leaderId: ayatAdmin.id,          // NEW
    nameEn: "Ayat Monthly Savings",
    description: "Monthly rotating savings group",
    originalLang: Language.EN,
    contributionAmount: "500.00",
    cycleDays: 15,
    maxMembers: 6,
    minMembers: 2,
    status: "OPEN",
  },
});

  await prisma.equbMember.createMany({
    data: [
      { condoId: ayat.id, equbId: equb.id, userId: ayatResident1.id, status: "APPROVED", joinedAt: new Date(), decidedById: ayatAdmin.id, decidedAt: new Date() },
      { condoId: ayat.id, equbId: equb.id, userId: ayatResident4.id, status: "APPROVED", joinedAt: new Date(), decidedById: ayatAdmin.id, decidedAt: new Date() },
    ],
    skipDuplicates: true,
  });
  console.log("  ✅ Equb (OPEN, 2/6 members)");

  // ---------------------------------------------------------------- Maintenance reports
  const r1 = await prisma.report.findFirst({ where: { condoId: ayat.id, title: "Leaking pipe under sink" } });
  if (!r1) {
    await prisma.report.create({
      data: {
        condoId: ayat.id,
        reporterId: ayatResident1.id,
        title: "Leaking pipe under sink",
        description: "Water is leaking under the kitchen sink, floor is wet.",
        originalLang: Language.EN,
        category: "PLUMBING",
        priority: "HIGH",
        status: "REPORTED",
        aiStatus: "OK",
        aiCategory: "PLUMBING",
        aiPriority: "HIGH",
        aiConfidence: 0.91,
        aiReason: "Water-related keywords detected; likely plumbing issue.",
      },
    });
  }
  const r2 = await prisma.report.findFirst({ where: { condoId: ayat.id, title: "Elevator stuck on floor 2" } });
  if (!r2) {
    await prisma.report.create({
      data: {
        condoId: ayat.id,
        reporterId: ayatResident4.id,
        title: "Elevator stuck on floor 2",
        description: "Elevator is stuck and has been out of service since morning.",
        originalLang: Language.EN,
        category: "ELEVATOR",
        priority: "URGENT",
        status: "REPORTED",
        aiStatus: "OK",
        aiCategory: "ELEVATOR",
        aiPriority: "URGENT",
        aiConfidence: 0.95,
        aiReason: "Elevator issue; potential safety hazard.",
      },
    });
  }
  console.log("  ✅ Reports");

  // ---------------------------------------------------------------- Announcement (Friday in all 3 languages)
  const annExisting = await prisma.announcement.findFirst({ where: { condoId: ayat.id, titleEn: "Water cut-off on Friday" } });
  let annId = annExisting?.id;
  if (!annExisting) {
    const ann = await prisma.announcement.create({
      data: {
        condoId: ayat.id,
        authorId: ayatAdmin.id,
        type: "GENERAL",
        isPinned: true,
        originalLang: Language.EN,
        titleAm: "የውሃ መቆራረጥ",
        titleOm: "Bishaan cufamu",
        titleEn: "Water cut-off on Friday",
        bodyAm: "ዓርብ ከጠዋቱ 8:00 እስከ 14:00 ውሃ ይቆራረጣል።",
        bodyOm: "Bishaan guyyaa Jimaataa sa'aatii 8:00 hanga 14:00tti cufama.",
        bodyEn: "Water will be cut off on Friday from 8:00 to 14:00.",
        summaryAm: ["ውሃ ይቆራረጣል", "8:00 እስከ 14:00", "ዓርብ"],
        summaryOm: ["Bishaan cufama", "8:00-14:00", "Jimaata"],
        summaryEn: ["Water cut", "8:00-14:00", "Friday"],
        aiStatus: "OK",
        publishedAt: new Date(),
      },
    });
    annId = ann.id;
  }
  console.log("  ✅ Announcement (Friday in AM/OM/EN)");

  // ---------------------------------------------------------------- Rooms & Lost/Found
  const room = await prisma.roomListing.findFirst({ where: { condoId: ayat.id, titleEn: "Two bedroom near Block A" } });
  if (!room) {
    await prisma.roomListing.create({
      data: {
        condoId: ayat.id,
        posterId: ayatResident1.id,
        model: "TWO_BEDROOM",
        price: "8000.00",
        originalLang: Language.EN,
        titleEn: "Two bedroom near Block A",
        descriptionEn: "Spacious 2-bedroom unit with balcony, near Block A entrance.",
        blockName: "Block A",
        floorNo: 1,
        contactPhone: "+251911000101",
        status: "AVAILABLE",
      },
    });
  }
  const lostItem = await prisma.lostFoundItem.findFirst({ where: { condoId: ayat.id, titleEn: "Black wallet found at gate" } });
  if (!lostItem) {
    await prisma.lostFoundItem.create({
      data: {
        condoId: ayat.id,
        reporterId: ayatResident4.id,
        type: "FOUND",
        category: "DOCUMENTS",
        originalLang: Language.EN,
        titleEn: "Black wallet found at gate",
        descriptionEn: "Black leather wallet found near the main gate this morning.",
        location: "Main Gate",
        dateLostFound: new Date("2027-01-10T08:00:00.000Z"),
        status: "OPEN",
      },
    });
  }
  console.log("  ✅ Room + Lost/found");

  // ---------------------------------------------------------------- Promotions
  const promoPending = await prisma.promotion.findFirst({ where: { businessName: "Bole Coffee House" } });
  if (!promoPending) {
    await prisma.promotion.create({
      data: {
        scope: "PLATFORM",
        postedById: systemUser.id,
        businessName: "Bole Coffee House",
        contactPerson: "Tigist",
        contactPhone: "+251911002001",
        category: "FOOD",
        originalLang: Language.EN,
        titleEn: "Fresh coffee 10% off",
        descriptionEn: "Get 10% off any fresh coffee this week at Bole Coffee House.",
        price: "500.00",
        paymentStatus: "PAID",
        status: "PENDING_REVIEW",
        expiresAt: new Date("2027-02-15T00:00:00.000Z"),
      },
    });
  }
  const promoApproved = await prisma.promotion.findFirst({ where: { businessName: "Ayat Supermarket" } });
  if (!promoApproved) {
    await prisma.promotion.create({
      data: {
        scope: "PLATFORM",
        postedById: systemUser.id,
        businessName: "Ayat Supermarket",
        contactPerson: "Dawit",
        contactPhone: "+251911002002",
        category: "SHOP",
        originalLang: Language.EN,
        titleEn: "Weekend grocery sale",
        descriptionEn: "20% off fresh produce and household items this weekend.",
        price: "750.00",
        paymentStatus: "PAID",
        status: "APPROVED",
        reviewedById: superAdmin.id,
        reviewedAt: new Date(),
        publishedAt: new Date(),
        expiresAt: new Date("2027-02-28T00:00:00.000Z"),
      },
    });
  }
  console.log("  ✅ Promotions");

  // ---------------------------------------------------------------- Notification
  const notif1 = await prisma.notification.findFirst({ where: { userId: ayatResident1.id, type: "PAYMENT_CREATED" } });
  if (!notif1) {
    await prisma.notification.create({
      data: {
        userId: ayatResident1.id,
        condoId: ayat.id,
        type: "PAYMENT_CREATED",
        payload: { message: "Your payment of 1500.00 ETB is awaiting admin approval." },
      },
    });
  }
  console.log("  ✅ Notification");

  // ---------------------------------------------------------------- Audit logs (real entity IDs)
  const auditSeeds = [
    { condoId: ayat.id, actorId: ayatAdmin.id, action: "RESIDENT_VERIFIED", entityType: "User", entityId: ayatResident1.id },
    { condoId: ayat.id, actorId: ayatAdmin.id, action: "ANNOUNCEMENT_PUBLISHED", entityType: "Announcement", entityId: annId! },
    { condoId: summit.id, actorId: summitAdmin.id, action: "RESIDENT_VERIFIED", entityType: "User", entityId: summitResident1.id },
  ];
  for (const log of auditSeeds) {
    const existing = await prisma.auditLog.findFirst({
      where: { condoId: log.condoId, action: log.action, entityId: log.entityId },
    });
    if (!existing) {
      await prisma.auditLog.create({
        data: { ...log, metadata: { seeded: true } },
      });
    }
  }
  console.log("  ✅ Audit logs (with real entity IDs)");

  console.log("\n🎉 Seed complete.\n");
  console.log("Test accounts:");
  console.log("  Super Admin:       +251911000001 / Admin123!");
  console.log("  Ayat Condo Admin:  +251911000010 / Admin123!");
  console.log("  Summit Admin:      +251911000020 / Admin123!");
  console.log("  Ayat Resident 1:   +251911000101 / Resident123!");
  console.log("  Ayat Resident 2:   +251911000102 / Resident123!  (PENDING)");
  console.log("  Ayat Resident 3:   +251911000103 / Resident123!  (PENDING)");
  console.log("  Ayat Resident 4:   +251911000104 / Resident123!");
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