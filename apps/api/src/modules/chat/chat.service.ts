import { PrismaClient } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { SendMessageBody } from "@smart-condo/contracts";
import { getPagination, paginated } from "../../lib/pagination";
import { emitToCondo } from "../../lib/socket";
import type { Request } from "express";

const prisma = new PrismaClient();

// ---------------------------------------------------------------- send message

export async function sendMessage(
  senderId: string,
  condoId: string,
  body: SendMessageBody
) {
  // Validate replyToId — must exist and be in the same condo
  let replyToOriginal: any = null;
  if (body.replyToId) {
    replyToOriginal = await prisma.chatMessage.findFirst({
      where: { id: body.replyToId, condoId, deletedAt: null },
      include: { sender: { select: { fullName: true } } },
    });
    if (!replyToOriginal) {
      throw new AppError(ErrorCode.NOT_FOUND, 404, "Replied-to message not found in this condo");
    }
  }

  const message = await prisma.chatMessage.create({
    data: {
      condoId,
      senderId,
      receiverId: null,        // room chat — no specific receiver
      replyToId: body.replyToId ?? null,
      lostFoundId: body.lostFoundId ?? null,
      content: body.content,
      type: "TEXT",
    },
    include: {
      sender: { select: { id: true, fullName: true } },
      replyTo: {
        include: { sender: { select: { id: true, fullName: true } } },
      },
    },
  });

  // Build a "reply preview" for the frontend
  const replyToPreview = message.replyTo
    ? `${message.replyTo.sender.fullName}: ${message.replyTo.content.slice(0, 80)}`
    : null;

  // Broadcast to condo room
  emitToCondo(condoId, "chat:message", {
    id: message.id,
    senderId: message.senderId,
    senderName: message.sender.fullName,
    content: message.content,
    replyToId: message.replyToId,
    replyToPreview,
    lostFoundId: message.lostFoundId,
    createdAt: message.createdAt.toISOString(),
  });

  // If this is a reply, notify the original author
  if (replyToOriginal && replyToOriginal.senderId !== senderId) {
    const notification = await prisma.notification.create({
      data: {
        userId: replyToOriginal.senderId,
        condoId,
        type: "CHAT_REPLY",
        payload: {
          messageId: message.id,
          fromUserId: senderId,
          fromName: message.sender.fullName,
          preview: body.content.slice(0, 100),
        },
      },
    });

    emitToCondo(condoId, "notification:new", {
      userId: replyToOriginal.senderId,
      notificationId: notification.id,
      type: "CHAT_REPLY",
      preview: body.content.slice(0, 100),
      fromName: message.sender.fullName,
    });
  }

  return {
    id: message.id,
    senderId: message.senderId,
    senderName: message.sender.fullName,
    content: message.content,
    replyToId: message.replyToId,
    replyToPreview,
    lostFoundId: message.lostFoundId,
    readAt: null,
    createdAt: message.createdAt.toISOString(),
  };
}

// ---------------------------------------------------------------- list messages

export async function listMessages(req: Request, condoId: string) {
  const p = getPagination(req);
  const where = { condoId, deletedAt: null };

  const [data, total] = await Promise.all([
    prisma.chatMessage.findMany({
      where,
      include: {
        sender: { select: { id: true, fullName: true } },
        replyTo: {
          include: { sender: { select: { id: true, fullName: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.chatMessage.count({ where }),
  ]);

  const messages = data.map((m) => ({
    id: m.id,
    senderId: m.senderId,
    senderName: m.sender.fullName,
    content: m.content,
    replyToId: m.replyToId,
    replyToPreview: m.replyTo
      ? `${m.replyTo.sender.fullName}: ${m.replyTo.content.slice(0, 80)}`
      : null,
    lostFoundId: m.lostFoundId,
    readAt: m.readAt?.toISOString() || null,
    createdAt: m.createdAt.toISOString(),
  }));

  return paginated(messages, total, p);
}

// ---------------------------------------------------------------- delete own message (soft)

export async function deleteMessage(
  userId: string,
  condoId: string,
  messageId: string
) {
  const message = await prisma.chatMessage.findFirst({
    where: { id: messageId, condoId, deletedAt: null },
  });
  if (!message) throw new AppError(ErrorCode.NOT_FOUND, 404, "Message not found");

  // Only the sender can delete their own message
  if (message.senderId !== userId) {
    throw new AppError(ErrorCode.FORBIDDEN, 403, "You can only delete your own messages");
  }

  await prisma.chatMessage.update({
    where: { id: messageId },
    data: { deletedAt: new Date() },
  });

  return { deleted: true, id: messageId };
}