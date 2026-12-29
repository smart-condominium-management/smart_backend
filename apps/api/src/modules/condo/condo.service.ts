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
  try {
    return await prisma.block.create({ data: { condoId, name, floors } });
  } catch (err: any) {
    if (err?.code === "P2002") {
      throw new AppError(ErrorCode.INVALID_STATE, 409, `Block "${name}" already exists in this condo`);
    }
    throw err;
  }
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

  try {
    return await prisma.unit.create({ data: { condoId, blockId, floorNo, unitNo } });
  } catch (err: any) {
    if (err?.code === "P2002") {
      throw new AppError(ErrorCode.INVALID_STATE, 409, `Unit "${unitNo}" already exists in this block`);
    }
    throw err;
  }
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

// ---------------------------------------------------------------- residents (masked Fayda)

export async function listResidents(req: Request, condoId: string, status?: string) {
  const p = getPagination(req);
  const where = { condoId, deletedAt: null, ...(status ? { status: status as any } : {}) };

  const [raw, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        fullName: true,
        phoneNumber: true,
        email: true,
        roles: true,
        status: true,
        preferredLanguage: true,
        condoId: true,
        unitId: true,
        unit: { include: { block: true } },
        faydaIdEncrypted: true,   // will be turned into faydaIdMasked below
        createdAt: true,
        verifiedAt: true,
        lastLoginAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.user.count({ where }),
  ]);

  // Never expose passwordHash, faydaIdHash, faydaIdEncrypted.
  // Instead: faydaIdMasked — last 4 chars of the encrypted blob as a stand-in.
  // (Proper last-4 digits of the original Fayda need storing them at registration — Phase 2.)
  const data = raw.map((u) => {
    const { faydaIdEncrypted, ...rest } = u;
    return {
      ...rest,
      faydaIdMasked: faydaIdEncrypted ? `****${faydaIdEncrypted.slice(-4)}` : null,
    };
  });

  return paginated(data, total, p);
}

export async function rejectResident(condoId: string, userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, condoId } });
  if (!user) throw new AppError(ErrorCode.NOT_FOUND, 404, "Resident not found");
  return prisma.user.update({ where: { id: userId }, data: { status: "SUSPENDED" } });
}

export async function suspendResident(condoId: string, userId: string) {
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

export async function resetResidentPassword(adminId: string, condoId: string, userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, condoId, deletedAt: null } });
  if (!user) throw new AppError(ErrorCode.NOT_FOUND, 404, "Resident not found");

  const raw = crypto.randomBytes(6).toString("base64url").replace(/[-_]/g, "").slice(0, 8);
  const tempPassword = `Tmp-${raw}`;
  const passwordHash = await bcrypt.hash(tempPassword, env.BCRYPT_SALT_ROUNDS);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash, mustChangePassword: true },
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
// ---------------------------------------------------------------- public: condo units (registration dropdowns)

export async function getPublicCondoUnits(code: string) {
  const condo = await prisma.condo.findUnique({
    where: { code },
    select: { id: true, name: true, code: true, status: true },
  });

  if (!condo || condo.status !== "ACTIVE") {
    throw new AppError(ErrorCode.CONDO_CODE_INVALID, 400, "Invalid condominium code");
  }

  const blocks = await prisma.block.findMany({
    where: { condoId: condo.id },
    orderBy: { name: "asc" },
    include: {
      units: {
        orderBy: [{ floorNo: "asc" }, { unitNo: "asc" }],
        select: { id: true, floorNo: true, unitNo: true },
      },
    },
  });

  // Flatten to a list of unit options with block info
  const units = blocks.flatMap((b) =>
    b.units.map((u) => ({
      id: u.id,
      blockId: b.id,
      blockName: b.name,
      floorNo: u.floorNo,
      unitNo: u.unitNo,
      label: `${b.name} - Floor ${u.floorNo} - Unit ${u.unitNo}`,
    }))
  );

  return {
    condo: { id: condo.id, name: condo.name, code: condo.code },
    blocks: blocks.map((b) => ({
      id: b.id,
      name: b.name,
      floors: b.floors,
      unitCount: b.units.length,
    })),
    units,
  };
}