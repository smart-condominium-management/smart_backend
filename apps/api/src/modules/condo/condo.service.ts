import { PrismaClient } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreateCondoBody } from "@smart-condo/contracts";
import crypto from "crypto";

const prisma = new PrismaClient();

// Generate a random 4-digit number for the condo code (e.g., CND-AYT-4821)
function generateCondoCode(name: string) {
  const prefix = name.substring(0, 3).toUpperCase();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `CND-${prefix}-${random}`;
}

export async function createCondo(superAdminId: string, body: CreateCondoBody) {
  // Retry loop in case the random code collides (rare, but possible)
  let code = "";
  let isUnique = false;
  for (let i = 0; i < 5; i++) {
    code = generateCondoCode(body.name);
    const existing = await prisma.condo.findUnique({ where: { code } });
    if (!existing) { isUnique = true; break; }
  }
  if (!isUnique) throw new AppError(ErrorCode.INTERNAL_ERROR, 500, "Failed to generate unique condo code");

  return prisma.condo.create({
    data: {
      code,
      name: body.name,
      city: body.city,
      subCity: body.subCity,
      woreda: body.woreda,
      kebele: body.kebele,
      address: body.address,
      treasuryBankName: body.treasury?.bankName,
      treasuryAccountNumber: body.treasury?.accountNumber,
      treasuryAccountName: body.treasury?.accountName,
      createdById: superAdminId,
    },
  });
}

export async function getCondos() {
  return prisma.condo.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
}

export async function createBlock(condoId: string, name: string, floors?: number) {
  return prisma.block.create({
    data: { condoId, name, floors },
  });
}

export async function getBlocks(condoId: string) {
  return prisma.block.findMany({
    where: { condoId },
    include: { _count: { select: { units: true } } },
    orderBy: { name: "asc" },
  });
}

export async function createUnit(condoId: string, blockId: string, floorNo: number, unitNo: string) {
  // Verify block belongs to this condo
  const block = await prisma.block.findUnique({ where: { id: blockId } });
  if (!block || block.condoId !== condoId) {
    throw new AppError(ErrorCode.NOT_FOUND, 404, "Block not found in this condo");
  }

  return prisma.unit.create({
    data: { condoId, blockId, floorNo, unitNo },
  });
}

export async function getUnits(condoId: string, blockId?: string) {
  return prisma.unit.findMany({
    where: { condoId, ...(blockId ? { blockId } : {}) },
    include: { block: { select: { name: true } } },
    orderBy: [{ blockId: "asc" }, { floorNo: "asc" }, { unitNo: "asc" }],
  });
}
export async function listResidents(condoId: string, status?: string) {
  return prisma.user.findMany({
    where: { condoId, deletedAt: null, ...(status ? { status: status as any } : {}) },
    include: { unit: { include: { block: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function rejectResident(condoId: string, userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, condoId } });
  if (!user) throw new AppError(ErrorCode.NOT_FOUND, 404, "Resident not found");
  return prisma.user.update({ where: { id: userId }, data: { status: "SUSPENDED" } });
}
export async function sendReminder(adminId: string, condoId: string, userId: string, message: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, condoId } });
  if (!user) throw new AppError(ErrorCode.NOT_FOUND, 404, "Resident not found");

  const notification = await prisma.notification.create({
    data: {
      userId,
      condoId,
      type: "PAYMENT_CREATED", // Reuse existing enum for prototype
      payload: { message, from: adminId, sentAt: new Date().toISOString() },
    },
  });

  return { message: "Reminder sent", notificationId: notification.id };
}