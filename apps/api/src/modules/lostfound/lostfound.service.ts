import { PrismaClient, Language, LostFoundStatus } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreateLostFoundBody } from "@smart-condo/contracts";

const prisma = new PrismaClient();

export async function createItem(reporterId: string, condoId: string, body: CreateLostFoundBody) {
  return prisma.lostFoundItem.create({
    data: {
      condoId,
      reporterId,
      type: body.type,
      category: body.category,
      originalLang: body.originalLang as Language,
      titleEn: body.title,
      descriptionEn: body.description,
      location: body.location,
      dateLostFound: new Date(body.dateLostFound),
      status: LostFoundStatus.OPEN,
    },
  });
}

export async function listItems(condoId: string, status?: LostFoundStatus) {
  return prisma.lostFoundItem.findMany({
    where: { condoId, deletedAt: null, ...(status ? { status } : {}) },
    include: { reporter: { select: { fullName: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateItemStatus(condoId: string, itemId: string, status: LostFoundStatus) {
  const item = await prisma.lostFoundItem.findUnique({ where: { id: itemId } });
  if (!item || item.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Item not found");

  return prisma.lostFoundItem.update({
    where: { id: itemId },
    data: { status },
  });
}
export async function getItemById(itemId: string, condoId: string) {
  const item = await prisma.lostFoundItem.findFirst({
    where: { id: itemId, condoId, deletedAt: null },
    include: { reporter: { select: { id: true, fullName: true } } },
  });
  if (!item) throw new AppError(ErrorCode.NOT_FOUND, 404, "Item not found");
  return item;
}

export async function claimItem(
  userId: string,
  condoId: string,
  itemId: string,
  proofNote?: string
) {
  const item = await prisma.lostFoundItem.findFirst({
    where: { id: itemId, condoId, deletedAt: null },
  });
  if (!item) throw new AppError(ErrorCode.NOT_FOUND, 404, "Item not found");

  // Can't claim your own report
  if (item.reporterId === userId) {
    throw new AppError(ErrorCode.INVALID_STATE, 409, "You cannot claim your own lost/found item");
  }

  if (item.claimedById) {
    throw new AppError(ErrorCode.INVALID_STATE, 409, "This item is already claimed by another user");
  }

  const updated = await prisma.lostFoundItem.update({
    where: { id: itemId },
    data: {
      claimedById: userId,
      claimVerified: false, // pending verification by admin
      status: "MATCHED",
    },
  });

  // Notify the reporter
  await prisma.notification.create({
    data: {
      userId: item.reporterId,
      condoId,
      type: "LOST_FOUND_CREATED", // reuse existing enum for prototype
      payload: {
        itemId,
        message: "Someone claimed your lost/found item",
        claimedById: userId,
        proofNote: proofNote ?? null,
      },
    },
  });

  return updated;
}

export async function verifyClaim(
  adminId: string,
  condoId: string,
  itemId: string
) {
  const item = await prisma.lostFoundItem.findFirst({
    where: { id: itemId, condoId, deletedAt: null },
  });
  if (!item) throw new AppError(ErrorCode.NOT_FOUND, 404, "Item not found");
  if (!item.claimedById) {
    throw new AppError(ErrorCode.INVALID_STATE, 409, "Item has no claim to verify");
  }

  return prisma.lostFoundItem.update({
    where: { id: itemId },
    data: {
      claimVerified: true,
      verifiedById: adminId,
      status: "CLAIMED",
    },
  });
}