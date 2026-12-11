import { PrismaClient, Language, AiStatus } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreateAnnouncementBody } from "@smart-condo/contracts";
import { translateAndSummarize } from "../../lib/ai";
import { emitToCondo } from "../../lib/socket";

const prisma = new PrismaClient();

// Helper to map the Prisma Language enum to our contract Language
const langMap: Record<Language, string> = {
  AM: "AM",
  OM: "OM",
  EN: "EN",
};

export async function createAnnouncement(
  authorId: string,
  condoId: string,
  body: CreateAnnouncementBody
) {
  // 1. Create the announcement with the original text in the correct language slot
  // and set aiStatus to PENDING.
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

  // 2. Call the AI service (this will be fast if AI_MODE=mock)
  // We do this *after* creating the record so the user doesn't wait for AI if the API is slow.
  // In a production app, you might do this in a background job, but for the prototype, we await it.
  const aiResult = await translateAndSummarize(
    body.title,
    body.body,
    body.originalLang
  );

  // 3. Update the announcement with the translations and summaries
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
      publishedAt: new Date(), // Mark as published
    },
  });

  // 4. Emit the real-time socket event
  emitToCondo(condoId, "announcement:published", {
    id: updatedAnnouncement.id,
    title: body.title, // Send original title for the event payload
    type: updatedAnnouncement.type,
    publishedAt: updatedAnnouncement.publishedAt,
  });

  return formatAnnouncementResponse(updatedAnnouncement, body.originalLang);
}

/**
 * Formats the announcement based on the requested language (with fallback).
 */function formatAnnouncementResponse(ann: any, requestedLang: string) {
  const availableLanguages: string[] = [];
  if (ann.titleAm) availableLanguages.push("AM");
  if (ann.titleOm) availableLanguages.push("OM");
  if (ann.titleEn) availableLanguages.push("EN");

  let title, body, summary, fallbackUsed = false;
  let actualLang = requestedLang;

  // Language fallback logic
  if (requestedLang === "AM" && ann.titleAm) {
    title = ann.titleAm; body = ann.bodyAm; summary = ann.summaryAm;
  } else if (requestedLang === "OM" && ann.titleOm) {
    title = ann.titleOm; body = ann.bodyOm; summary = ann.summaryOm;
  } else if (requestedLang === "EN" && ann.titleEn) {
    title = ann.titleEn; body = ann.bodyEn; summary = ann.summaryEn;
  } else {
    // Fallback to original language
    // NOTE: Prisma enum values are 'AM' | 'OM' | 'EN' but the DB columns
    // are camelCase ('titleAm', 'titleOm', 'titleEn'). Convert properly.
    fallbackUsed = true;
    actualLang = ann.originalLang;
    const suffix = ann.originalLang.charAt(0).toUpperCase() + ann.originalLang.slice(1).toLowerCase(); // "AM" -> "Am"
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

/**
 * List announcements for a condo, optionally filtering by language.
 */
export async function listAnnouncements(condoId: string, requestedLang: string) {
  const announcements = await prisma.announcement.findMany({
    where: {
      condoId,
      publishedAt: { not: null },
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } },
      ],
    },
    orderBy: [
      { isPinned: "desc" },
      { publishedAt: "desc" },
    ],
  });

  return announcements.map((ann) => formatAnnouncementResponse(ann, requestedLang));
}
export async function previewAnnouncement(body: CreateAnnouncementBody) {
  // Call AI without saving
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
// Add to the bottom of the file:
export async function getReadStats(announcementId: string, condoId: string) {
  const ann = await prisma.announcement.findFirst({ where: { id: announcementId, condoId } });
  if (!ann) throw new AppError(ErrorCode.NOT_FOUND, 404, "Announcement not found");

  const totalResidents = await prisma.user.count({ where: { condoId, roles: { has: "RESIDENT" }, status: "ACTIVE" } });
  const readCount = await prisma.announcementRead.count({ where: { announcementId } });

  return {
    totalResidents,
    readCount,
    unreadCount: totalResidents - readCount,
    readPercentage: totalResidents === 0 ? 0 : Math.round((readCount / totalResidents) * 100),
  };
}