import { PrismaClient } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreateCondoBody } from "@smart-condo/contracts";
import { getPagination, paginated } from "../../lib/pagination";
import type { Request } from "express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { env } from "../../config/env";

const prisma = new PrismaClient();

function generateCondoCode(name: string) {
  const prefix = name.substring(0, 3).toUpperCase();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `CND-${prefix}-${random}`;
}

export async function createCondo(superAdminId: string, body: CreateCondoBody) {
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
      code, name: body.name, city: body.city, subCity: body.subCity, woreda: body.woreda, kebele: body.kebele, address: body.address,
      treasuryBankName: body.treasury?.bankName, treasuryAccountNumber: body.treasury?.accountNumber, treasuryAccountName: body.treasury?.accountName,
      createdById: superAdminId,
    },
  });
}

export async function getCondos() {
  return prisma.condo.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" } });
}

export async function createBlock(condoId: string, name: string, floors?: number) {
  return prisma.block.create({ data: { condoId, name, floors } });
}

export async function getBlocks(req: Request, condoId: string) {
  const p = getPagination(req);
  const where = { condoId };
  const [data, total] = await Promise.all([
    prisma.block.findMany({ where, include: { _count: { select: { units: true } } }, orderBy: { name: "asc" }, skip: p.skip, take: p.limit }),
    prisma.block.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function createUnit(condoId: string, blockId: string, floorNo: number, unitNo: string) {
  const block = await prisma.block.findUnique({ where: { id: blockId } });
  if (!block || block.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Block not found in this condo");
  return prisma.unit.create({ data: { condoId, blockId, floorNo, unitNo } });
}

export async function getUnits(req: Request, condoId: string, blockId?: string) {
  const p = getPagination(req);
  const where = { condoId, ...(blockId ? { blockId } : {}) };
  const [data, total] = await Promise.all([
    prisma.unit.findMany({ where, include: { block: { select: { name: true } } }, orderBy: [{ blockId: "asc" }, { floorNo: "asc" }, { unitNo: "asc" }], skip: p.skip, take: p.limit }),
    prisma.unit.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function listResidents(req: Request, condoId: string, status?: string) {
  const p = getPagination(req);
  const where = { condoId, deletedAt: null, ...(status ? { status: status as any } : {}) };
  const [data, total] = await Promise.all([
    prisma.user.findMany({ where, include: { unit: { include: { block: true } } }, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.limit }),
    prisma.user.count({ where }),
  ]);
  return paginated(data, total, p);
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
    data: { userId, condoId, type: "PAYMENT_CREATED", payload: { message, from: adminId, sentAt: new Date().toISOString() } },
  });
  return { message: "Reminder sent", notificationId: notification.id };
}

// ---------------------------------------------------------------- admin: reset resident password

export async function resetResidentPassword(
  adminId: string,
  condoId: string,
  userId: string
) {
  const user = await prisma.user.findFirst({
    where: { id: userId, condoId, deletedAt: null },
  });
  if (!user) throw new AppError(ErrorCode.NOT_FOUND, 404, "Resident not found");

  // Generate a short, readable temp password (e.g., "Tmp-4f8k2j9x")
  const raw = crypto.randomBytes(6).toString("base64url").replace(/[-_]/g, "").slice(0, 8);
  const tempPassword = `Tmp-${raw}`;

  const passwordHash = await bcrypt.hash(tempPassword, env.BCRYPT_SALT_ROUNDS);

  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      mustChangePassword: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      condoId,
      actorId: adminId,
      action: "RESIDENT_PASSWORD_RESET",
      entityType: "User",
      entityId: userId,
      metadata: { by: "CONDO_ADMIN" },
    },
  });

  return {
    userId,
    fullName: user.fullName,
    phoneNumber: user.phoneNumber,
    tempPassword,
    mustChangePassword: true,
    message: "Password reset. Share this temporary password with the resident. They must change it on next login.",
  };
}