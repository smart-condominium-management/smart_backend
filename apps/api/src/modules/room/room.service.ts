import { PrismaClient, Language, RoomListingStatus } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreateRoomBody } from "@smart-condo/contracts";

const prisma = new PrismaClient();

export async function createRoom(posterId: string, condoId: string, body: CreateRoomBody) {
  return prisma.roomListing.create({
    data: {
      condoId,
      posterId,
      model: body.model,
      price: body.price,
      originalLang: body.originalLang as Language,
      titleEn: body.title, // For prototype, save in original lang slot only
      descriptionEn: body.description,
      blockName: body.blockName,
      floorNo: body.floorNo,
      contactPhone: body.contactPhone,
      status: RoomListingStatus.AVAILABLE,
    },
  });
}

export async function listRooms(condoId: string, status?: RoomListingStatus) {
  return prisma.roomListing.findMany({
    where: { condoId, deletedAt: null, ...(status ? { status } : {}) },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateRoomStatus(userId: string, condoId: string, roomId: string, status: RoomListingStatus) {
  const room = await prisma.roomListing.findUnique({ where: { id: roomId } });
  if (!room || room.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Room not found");
  
  // Only poster or admin can update
  // (In the controller we'll pass a role check; here, we trust the caller)
  return prisma.roomListing.update({
    where: { id: roomId },
    data: { status },
  });
}