import { PrismaClient, Language, AiStatus } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreateAnnouncementBody } from "@smart-condo/contracts";
import { translateAndSummarize } from "../../lib/ai";
import { emitToCondo } from "../../lib/socket";

const prisma = new PrismaClient();

export async function createAnnouncement(
  authorId: string,
  condoId: string,
  body: CreateAnnouncementBody
) {
  const announcement = await prisma.announcement.create({
    data: {
      condoId,
      authorId,
      type: body.type,
      isPinned: body.isPinned ?? false,
      originalLang: body.originalLang as Language,
      titleAm: body.originalLang === "AM" ? body.title : null,
      titleOm: body.originalLang === "OM" ? body.title : null,
      titleEn: body.originalLang === "EN" ? body.title : null,
      bodyAm: body.originalLang === "AM" ? body.body : null,
      bodyOm: body.originalLang === "OM" ? body.body : null,
      bodyEn: body.originalLang === "EN" ? body.body : null,
      aiStatus: AiStatus.PENDING,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
    },
  });

  const aiResult = await translateAndSummarize(body.title, body.body, body.originalLang);

  const updatedAnnouncement = await prisma.announcement.update({
    where: { id: announcement.id },
    data: {
      titleAm: aiResult.titleAm,
      titleOm: aiResult.titleOm,
      titleEn: aiResult.titleEn,
      bodyAm: aiResult.bodyAm,
      bodyOm: aiResult.bodyOm,
      bodyEn: aiResult.bodyEn,
      summaryAm: aiResult.summaryAm,
      summaryOm: aiResult.summaryOm,
      summaryEn: aiResult.summaryEn,
      aiStatus: aiResult.aiStatus === "OK" ? AiStatus.OK : AiStatus.FALLBACK,
      publishedAt: new Date(),
    },
  });

  // Audit log so real publishes appear in Recent Activity
  await prisma.auditLog.create({
    data: {
      condoId,
      actorId: authorId,
      action: "ANNOUNCEMENT_PUBLISHED",
      entityType: "Announcement",
      entityId: updatedAnnouncement.id,
      metadata: { title: body.title, type: body.type },
    },
  });

  emitToCondo(condoId, "announcement:published", {
    id: updatedAnnouncement.id,
    title: body.title,
    type: updatedAnnouncement.type,
    publishedAt: updatedAnnouncement.publishedAt,
  });

  return formatAnnouncementResponse(updatedAnnouncement, body.originalLang);
}

export async function previewAnnouncement(body: CreateAnnouncementBody) {
  const aiResult = await translateAndSummarize(body.title, body.body, body.originalLang);
  return {
    preview: true,
    originalLang: body.originalLang,
    titleAm: aiResult.titleAm,
    titleOm: aiResult.titleOm,
    titleEn: aiResult.titleEn,
    bodyAm: aiResult.bodyAm,
    bodyOm: aiResult.bodyOm,
    bodyEn: aiResult.bodyEn,
    summaryAm: aiResult.summaryAm,
    summaryOm: aiResult.summaryOm,
    summaryEn: aiResult.summaryEn,
    aiStatus: aiResult.aiStatus,
  };
}

function formatAnnouncementResponse(ann: any, requestedLang: string) {
  const availableLanguages: string[] = [];
  if (ann.titleAm) availableLanguages.push("AM");
  if (ann.titleOm) availableLanguages.push("OM");
  if (ann.titleEn) availableLanguages.push("EN");

  let title, body, summary, fallbackUsed = false;
  let actualLang = requestedLang;

  if (requestedLang === "AM" && ann.titleAm) {
    title = ann.titleAm; body = ann.bodyAm; summary = ann.summaryAm;
  } else if (requestedLang === "OM" && ann.titleOm) {
    title = ann.titleOm; body = ann.bodyOm; summary = ann.summaryOm;
  } else if (requestedLang === "EN" && ann.titleEn) {
    title = ann.titleEn; body = ann.bodyEn; summary = ann.summaryEn;
  } else {
    fallbackUsed = true;
    actualLang = ann.originalLang;
    const suffix = ann.originalLang.charAt(0).toUpperCase() + ann.originalLang.slice(1).toLowerCase();
    title = ann[`title${suffix}`];
    body = ann[`body${suffix}`];
    summary = ann[`summary${suffix}`] || [];
  }

  return {
    id: ann.id,
    type: ann.type,
    isPinned: ann.isPinned,
    originalLang: ann.originalLang,
    title,
    body,
    language: actualLang,
    fallbackUsed,
    availableLanguages,
    summary,
    aiStatus: ann.aiStatus,
    publishedAt: ann.publishedAt?.toISOString() || null,
    createdAt: ann.createdAt.toISOString(),
  };
}

export async function listAnnouncements(condoId: string, requestedLang: string) {
  const announcements = await prisma.announcement.findMany({
    where: {
      condoId,
      publishedAt: { not: null },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
  });
  return announcements.map((ann) => formatAnnouncementResponse(ann, requestedLang));
}

export async function getReadStats(announcementId: string, condoId: string) {
  const ann = await prisma.announcement.findFirst({ where: { id: announcementId, condoId } });
  if (!ann) throw new AppError(ErrorCode.NOT_FOUND, 404, "Announcement not found");

  const totalResidents = await prisma.user.count({
    where: { condoId, roles: { has: "RESIDENT" }, status: "ACTIVE" },
  });
  const readCount = await prisma.announcementRead.count({ where: { announcementId } });

  return {
    totalResidents,
    readCount,
    unreadCount: totalResidents - readCount,
    readPercentage: totalResidents === 0 ? 0 : Math.round((readCount / totalResidents) * 100),
  };
}