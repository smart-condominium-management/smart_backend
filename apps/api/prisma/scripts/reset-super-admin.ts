import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const phone = process.argv[2];
  if (!phone) {
    console.error("Usage: npx tsx prisma/scripts/reset-super-admin.ts +251911000001");
    process.exit(1);
  }

  const user = await prisma.user.findFirst({ where: { phoneNumber: phone } });
  if (!user) {
    console.error(`No user with phone ${phone}`);
    process.exit(1);
  }
  if (!user.roles.includes("SUPER_ADMIN")) {
    console.error(`${phone} is not a SUPER_ADMIN. Use /super/users/:id/reset-password instead.`);
    process.exit(1);
  }

  const tempPassword = "TempPass123!";
  const hash = await bcrypt.hash(tempPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: hash, mustChangePassword: true },
  });

  console.log(`Reset ${user.fullName} (${user.phoneNumber}) → temp password: ${tempPassword}`);
  console.log("They must change it on next login.");
}

main().finally(() => prisma.$disconnect());