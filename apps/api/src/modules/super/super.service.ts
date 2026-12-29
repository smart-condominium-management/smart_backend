import { PrismaClient, PromotionStatus, PaymentStatus } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import { getPagination, paginated } from "../../lib/pagination";
import type { Request } from "express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { env } from "../../config/env";
const prisma = new PrismaClient();

// ---------------------------------------------------------------- Condos
export async function createCondo(superAdminId: string, body: {
  name: string;
  city?: string;
  subCity?: string;
  woreda?: string;
  kebele?: string;
  address: string;
  gpsCoordinates?: { lat: number; lng: number };
  treasury?: { bankName: string; accountNumber: string; accountName: string };
}) {
  const prefix = body.name.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, "X");
  let code = "";
  let isUnique = false;
  for (let i = 0; i < 10; i++) {
    const random = Math.floor(1000 + Math.random() * 9000);
    code = `CND-${prefix}-${random}`;
    const existing = await prisma.condo.findUnique({ where: { code } });
    if (!existing) { isUnique = true; break; }
  }
  if (!isUnique) throw new AppError(ErrorCode.INTERNAL_ERROR, 500, "Could not generate unique condo code");

  return prisma.condo.create({
    data: {
      code,
      name: body.name,
      city: body.city ?? "Addis Ababa",
      subCity: body.subCity,
      woreda: body.woreda,
      kebele: body.kebele,
      address: body.address,
      gpsCoordinates: body.gpsCoordinates ?? undefined,
      treasuryBankName: body.treasury?.bankName,
      treasuryAccountNumber: body.treasury?.accountNumber,
      treasuryAccountName: body.treasury?.accountName,
      createdById: superAdminId,
    },
  });
}

export async function listCondos(req: Request) {
  const p = getPagination(req);
  const where = { deletedAt: null };
  const [data, total] = await Promise.all([
    prisma.condo.findMany({
      where,
      include: { _count: { select: { users: true, blocks: true, units: true } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.condo.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function getCondo(id: string) {
  const condo = await prisma.condo.findUnique({
    where: { id },
    include: {
      blocks: true,
      units: true,
      users: { select: { id: true, fullName: true, roles: true } },
    },
  });
  if (!condo) throw new AppError(ErrorCode.NOT_FOUND, 404, "Condo not found");
  return condo;
}

// ---------------------------------------------------------------- Summary (per-condo counts)
export async function getCondoSummary(condoId: string) {
  const condo = await prisma.condo.findUnique({
    where: { id: condoId },
    select: { id: true, name: true, code: true, status: true },
  });
  if (!condo) throw new AppError(ErrorCode.NOT_FOUND, 404, "Condo not found");

  const [
    residents,
    pendingResidents,
    payments,
    pendingPayments,
    approvedPayments,
    equbs,
    activeEqubs,
    iddirs,
    openClaims,
    reports,
    openReports,
    rooms,
    availableRooms,
    lostFound,
    openLostFound,
  ] = await Promise.all([
    prisma.user.count({ where: { condoId, roles: { has: "RESIDENT" }, status: "ACTIVE", deletedAt: null } }),
    prisma.user.count({ where: { condoId, status: "PENDING_ACTIVATION", deletedAt: null } }),
    prisma.payment.count({ where: { condoId } }),
    prisma.payment.count({ where: { condoId, status: "PENDING" } }),
    prisma.payment.count({ where: { condoId, status: "APPROVED" } }),
    prisma.equb.count({ where: { condoId, deletedAt: null } }),
    prisma.equb.count({ where: { condoId, status: "ACTIVE" } }),
    prisma.iddir.count({ where: { condoId, deletedAt: null } }),
    prisma.iddirClaim.count({ where: { condoId, status: "SUBMITTED" } }),
    prisma.report.count({ where: { condoId, deletedAt: null } }),
    prisma.report.count({ where: { condoId, status: { in: ["REPORTED", "ASSIGNED", "IN_PROGRESS"] }, deletedAt: null } }),
    prisma.roomListing.count({ where: { condoId, deletedAt: null } }),
    prisma.roomListing.count({ where: { condoId, status: "AVAILABLE", deletedAt: null } }),
    prisma.lostFoundItem.count({ where: { condoId, deletedAt: null } }),
    prisma.lostFoundItem.count({ where: { condoId, status: "OPEN", deletedAt: null } }),
  ]);

  return {
    condo,
    counts: {
      residents,
      pendingResidents,
      payments,
      pendingPayments,
      approvedPayments,
      equbs,
      activeEqubs,
      iddirs,
      openClaims,
      reports,
      openReports,
      rooms,
      availableRooms,
      lostFound,
      openLostFound,
    },
  };
}
export async function assignCondoAdmin(condoId: string, phoneNumber: string, fullName: string) {
  const condo = await prisma.condo.findUnique({ where: { id: condoId } });
  if (!condo) throw new AppError(ErrorCode.NOT_FOUND, 404, "Condo not found");

  let user = await prisma.user.findFirst({ where: { phoneNumber } });

  if (!user) {
    // Brand-new user — create as CONDO_ADMIN in the target condo
    user = await prisma.user.create({
      data: {
        fullName,
        phoneNumber,
        passwordHash: "!temp",
        mustChangePassword: true,
        roles: ["CONDO_ADMIN"],
        status: "ACTIVE",
        condoId,
      },
    });
    return user;
  }

  // Existing user — refuse to reassign across condos if they're already in one
  if (user.condoId && user.condoId !== condoId) {
    throw new AppError(
      ErrorCode.INVALID_STATE,
      409,
      `User ${phoneNumber} already belongs to a different condominium. Use their existing condo's admin, or remove them first.`
    );
  }

  // Same condo (or no condo yet) — safe to add the admin role
  return prisma.user.update({
    where: { id: user.id },
    data: {
      roles: { set: Array.from(new Set([...user.roles, "CONDO_ADMIN"])) as any },
      condoId,
      status: "ACTIVE",
    },
  });
}

// ---------------------------------------------------------------- Per-condo drilldowns

export async function listCondoResidents(req: Request, condoId: string, status?: string) {
  const p = getPagination(req);
  const where: any = { condoId, deletedAt: null, roles: { has: "RESIDENT" } };
  if (status) where.status = status;
  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: { unit: { include: { block: true } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.user.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function listCondoEqubs(req: Request, condoId: string, status?: string) {
  const p = getPagination(req);
  const where: any = { condoId, deletedAt: null };
  if (status) where.status = status;
  const [data, total] = await Promise.all([
    prisma.equb.findMany({
      where,
      include: { _count: { select: { members: true } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.equb.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function listCondoIddirs(req: Request, condoId: string) {
  const p = getPagination(req);
  const where: any = { condoId, deletedAt: null };
  const [data, total] = await Promise.all([
    prisma.iddir.findMany({
      where,
      include: { _count: { select: { members: true, claims: true } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.iddir.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function listCondoRooms(req: Request, condoId: string, status?: string) {
  const p = getPagination(req);
  const where: any = { condoId, deletedAt: null };
  if (status) where.status = status;
  const [data, total] = await Promise.all([
    prisma.roomListing.findMany({
      where,
      include: { poster: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.roomListing.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function listCondoLostFound(req: Request, condoId: string, status?: string) {
  const p = getPagination(req);
  const where: any = { condoId, deletedAt: null };
  if (status) where.status = status;
  const [data, total] = await Promise.all([
    prisma.lostFoundItem.findMany({
      where,
      include: { reporter: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.lostFoundItem.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function listCondoReports(req: Request, condoId: string, status?: string, category?: string) {
  const p = getPagination(req);
  const where: any = { condoId, deletedAt: null };
  if (status) where.status = status;
  if (category) where.category = category;
  const [data, total] = await Promise.all([
    prisma.report.findMany({
      where,
      include: { reporter: { select: { fullName: true } } },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      skip: p.skip,
      take: p.limit,
    }),
    prisma.report.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function listCondoPayments(req: Request, condoId: string, status?: string) {
  const p = getPagination(req);
  const where: any = { condoId };
  if (status) where.status = status;
  const [data, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: { payer: { select: { fullName: true, unit: { select: { unitNo: true } } } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.payment.count({ where }),
  ]);
  return paginated(data, total, p);
}

// ---------------------------------------------------------------- Promotions
export async function listPromotions(req: Request, status?: PromotionStatus) {
  const p = getPagination(req);
  const where = status ? { status } : {};
  const [data, total] = await Promise.all([
    prisma.promotion.findMany({
      where,
      include: { postedBy: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.promotion.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function markPromotionPaid(promotionId: string) {
  const promo = await prisma.promotion.findUnique({ where: { id: promotionId } });
  if (!promo) throw new AppError(ErrorCode.NOT_FOUND, 404, "Promotion not found");
  return prisma.promotion.update({ where: { id: promotionId }, data: { paymentStatus: "PAID" } });
}

// ---------------------------------------------------------------- Payments (platform-wide list)
export async function listAllPayments(req: Request, status?: PaymentStatus) {
  const p = getPagination(req);
  const where = status ? { status } : {};
  const [data, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: {
        payer: { select: { fullName: true, unit: { select: { unitNo: true } } } },
        condo: { select: { id: true, name: true, code: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.payment.count({ where }),
  ]);
  return paginated(data, total, p);
}

// ---------------------------------------------------------------- Revenue
export async function getRevenue() {
  const promos = await prisma.promotion.aggregate({
    where: { paymentStatus: "PAID" },
    _sum: { price: true },
    _count: true,
  });

  const residentPayments = await prisma.payment.aggregate({
    where: { status: "APPROVED" },
    _sum: { amount: true },
    _count: true,
  });

  return {
    platformRevenue: promos._sum.price?.toString() ?? "0.00",
    paidPromotions: promos._count,
    totalResidentPayments: residentPayments._sum.amount?.toString() ?? "0.00",
    residentPaymentCount: residentPayments._count,
  };
}

export async function getDashboard() {
  const [condos, residents, pendingPayments, pendingPromotions] = await Promise.all([
    prisma.condo.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { roles: { has: "RESIDENT" }, deletedAt: null } }),
    prisma.payment.count({ where: { status: "PENDING" } }),
    prisma.promotion.count({ where: { status: "PENDING_REVIEW" } }),
  ]);
  return { condos, residents, pendingPayments, pendingPromotions };
}

export async function getAuditLog(req: Request) {
  const p = getPagination(req);
  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({
      take: p.limit,
      skip: p.skip,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { fullName: true, roles: true } } },
    }),
    prisma.auditLog.count(),
  ]);
  return paginated(data, total, p);
}
// ---------------------------------------------------------------- reset any user's password

export async function resetAnyUserPassword(superAdminId: string, userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt) throw new AppError(ErrorCode.NOT_FOUND, 404, "User not found");

  // Guard: super admin should not be able to reset the SYSTEM user
  if (user.phoneNumber === "+251000000000") {
    throw new AppError(ErrorCode.INVALID_STATE, 409, "Cannot reset the SYSTEM user");
  }

  const raw = crypto.randomBytes(6).toString("base64url").replace(/[-_]/g, "").slice(0, 8);
  const tempPassword = `Tmp-${raw}`;
  const passwordHash = await bcrypt.hash(tempPassword, env.BCRYPT_SALT_ROUNDS);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash, mustChangePassword: true },
  });

  await prisma.auditLog.create({
    data: {
      condoId: user.condoId,
      actorId: superAdminId,
      action: "USER_PASSWORD_RESET",
      entityType: "User",
      entityId: userId,
      metadata: { by: "SUPER_ADMIN", targetRoles: user.roles },
    },
  });

  return {
    userId,
    fullName: user.fullName,
    phoneNumber: user.phoneNumber,
    roles: user.roles,
    tempPassword,
    mustChangePassword: true,
    message: "Password reset. Share this temporary password with the user. They must change it on next login.",
  };
}