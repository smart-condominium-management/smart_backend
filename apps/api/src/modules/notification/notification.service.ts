import { PrismaClient, NotificationType } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import { getPagination, paginated } from "../../lib/pagination";
import type { Request } from "express";

const prisma = new PrismaClient();

export async function listMyNotifications(req: Request, userId: string) {
  const p = getPagination(req);
  const where = { userId };

  const [data, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.notification.count({ where }),
  ]);

  return paginated(
    data.map((n) => ({
      id: n.id,
      type: n.type,
      payload: n.payload,
      readAt: n.readAt?.toISOString() || null,
      createdAt: n.createdAt.toISOString(),
    })),
    total,
    p
  );
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const notif = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });
  if (!notif) throw new AppError(ErrorCode.NOT_FOUND, 404, "Notification not found");

  if (notif.readAt) {
    return notif; // already read
  }

  return prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });
}

export async function markAllRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return { markedRead: result.count };
}

export async function unreadCount(userId: string) {
  const count = await prisma.notification.count({
    where: { userId, readAt: null },
  });
  return { unread: count };
}