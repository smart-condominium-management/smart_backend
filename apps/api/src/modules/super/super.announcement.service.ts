import { PrismaClient, Language, AiStatus } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import { translateAndSummarize } from "../../lib/ai";
import { emitToCondo } from "../../lib/socket";
import { getPagination, paginated } from "../../lib/pagination";
import type { Request } from "express";
import type { CreateAnnouncementBody } from "@smart-condo/contracts";

const prisma = new PrismaClient();

// Create an announcement from a super admin.
// If `condoId` is provided → publish to that condo.
// If `condoId` is null → create a platform-wide announcement (we pick the first active condo to satisfy FK; or a design where super posts to the first condo is fine for prototype).
export async function createSuperAnnouncement(
  superAdminId: string,
  body: CreateAnnouncementBody & { condoId?: string }
) {
  let targetCondoId = body.condoId;

  if (!targetCondoId) {
    // Platform-wide announcement: pick the first active condo for the FK.
    // A cleaner model would be a platformAnnouncements table, but for prototype we attach it to one condo.
    const firstCondo = await prisma.condo.findFirst({ where: { status: "ACTIVE", deletedAt: null } });
    if (!firstCondo) throw new AppError(ErrorCode.INVALID_STATE, 409, "No active condo found");
    targetCondoId = firstCondo.id;
  } else {
    const condo = await prisma.condo.findUnique({ where: { id: targetCondoId } });
    if (!condo) throw new AppError(ErrorCode.NOT_FOUND, 404, "Condo not found");
  }

  const announcement = await prisma.announcement.create({
    data: {
      condoId: targetCondoId,
      authorId: superAdminId,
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

  const updated = await prisma.announcement.update({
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

  await prisma.auditLog.create({
    data: {
      condoId: targetCondoId,
      actorId: superAdminId,
      action: "ANNOUNCEMENT_PUBLISHED",
      entityType: "Announcement",
      entityId: updated.id,
      metadata: { title: body.title, type: body.type, scope: "super" },
    },
  });

  emitToCondo(targetCondoId, "announcement:published", {
    id: updated.id,
    title: body.title,
    type: updated.type,
    publishedAt: updated.publishedAt,
  });

  return formatAnnouncementResponse(updated, body.originalLang);
}

export async function listSuperAnnouncements(req: Request) {
  const p = getPagination(req);
  const where: any = { publishedAt: { not: null } };

  const [data, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      include: {
        condo: { select: { id: true, name: true, code: true } },
        author: { select: { fullName: true, roles: true } },
      },
      orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
      skip: p.skip,
      take: p.limit,
    }),
    prisma.announcement.count({ where }),
  ]);

  return paginated(
    data.map((a: any) => ({
      ...a,
      title: a.titleEn || a.titleAm || a.titleOm,
      body: a.bodyEn || a.bodyAm || a.bodyOm,
    })),
    total,
    p
  );
}

export async function updateSuperAnnouncement(
  superAdminId: string,
  id: string,
  body: Partial<CreateAnnouncementBody>
) {
  const ann = await prisma.announcement.findUnique({ where: { id } });
  if (!ann) throw new AppError(ErrorCode.NOT_FOUND, 404, "Announcement not found");

  const data: any = {};
  if (body.type) data.type = body.type;
  if (body.title) {
    // Write to the matching language slot based on originalLang
    const lang = ann.originalLang;
    data[`title${lang === "AM" ? "Am" : lang === "OM" ? "Om" : "En"}`] = body.title;
  }
  if (body.body) {
    const lang = ann.originalLang;
    data[`body${lang === "AM" ? "Am" : lang === "OM" ? "Om" : "En"}`] = body.body;
  }
  if (typeof body.isPinned === "boolean") data.isPinned = body.isPinned;
  if (body.expiresAt !== undefined) data.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

  const updated = await prisma.announcement.update({ where: { id }, data });

  return formatAnnouncementResponse(updated, updated.originalLang);
}

export async function deleteSuperAnnouncement(superAdminId: string, id: string) {
  const ann = await prisma.announcement.findUnique({ where: { id } });
  if (!ann) throw new AppError(ErrorCode.NOT_FOUND, 404, "Announcement not found");

  // Soft delete
  await prisma.announcement.update({ where: { id }, data: { deletedAt: new Date() } });

  await prisma.auditLog.create({
    data: {
      condoId: ann.condoId,
      actorId: superAdminId,
      action: "ANNOUNCEMENT_DELETED",
      entityType: "Announcement",
      entityId: id,
      metadata: { title: ann.titleEn || ann.titleAm || ann.titleOm },
    },
  });

  return { deleted: true, id };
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
    condoId: ann.condoId,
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