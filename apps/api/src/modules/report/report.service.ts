import { PrismaClient, ReportStatus, Language, AiStatus } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreateReportBody, UpdateReportStatusBody } from "@smart-condo/contracts";
import { triageMaintenance } from "../../lib/ai";
import { fileUrl } from "../../lib/storage";
import { emitToCondo, emitToUser } from "../../lib/socket";
import { getPagination, paginated } from "../../lib/pagination";
import type { Request } from "express";

const prisma = new PrismaClient();

// ---------------------------------------------------------------- resident: create report

export async function createReport(
  reporterId: string,
  condoId: string,
  body: CreateReportBody,
  filePath: string | null
) {
  // 1. Create the report with PENDING aiStatus
  const report = await prisma.report.create({
    data: {
      condoId,
      reporterId,
      title: body.title,
      description: body.description,
      originalLang: body.originalLang as Language,
      photoUrl: filePath ? fileUrl(filePath) : null,
      unitId: body.unitId ?? null,
      status: ReportStatus.REPORTED,
      aiStatus: AiStatus.PENDING,
    },
    include: { reporter: { select: { fullName: true } } },
  });

  // 2. Run AI triage
  const triage = await triageMaintenance(body.title, body.description, filePath ?? undefined);

  // 3. Update with AI results
  const updated = await prisma.report.update({
    where: { id: report.id },
    data: {
      category: triage.category,
      priority: triage.priority,
      aiCategory: triage.category,
      aiPriority: triage.priority,
      aiConfidence: triage.confidence,
      aiReason: triage.reason,
      aiSuggestion: triage.suggestion, 
      aiStatus: triage.aiStatus === "OK" ? AiStatus.OK : AiStatus.FALLBACK,
    },
  });

  // 4. Real-time event to admins in this condo
  emitToCondo(condoId, "report:created", {
    id: updated.id,
    title: updated.title,
    category: updated.category,
    priority: updated.priority,
    reporterName: report.reporter.fullName,
    createdAt: updated.createdAt,
  });

  return updated;
}

// ---------------------------------------------------------------- resident: list own reports

export async function listMyReports(req: Request, userId: string) {
  const p = getPagination(req);
  const where = { reporterId: userId, deletedAt: null };
  const [data, total] = await Promise.all([
    prisma.report.findMany({ where, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.limit }),
    prisma.report.count({ where }),
  ]);
  return paginated(data, total, p);
}

// ---------------------------------------------------------------- admin: list condo reports

export async function listCondoReports(
  req: Request,
  condoId: string,
  status?: ReportStatus,
  category?: string
) {
  const p = getPagination(req);
  const where = {
    condoId,
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(category ? { category: category as any } : {}),
  };
  const [data, total] = await Promise.all([
    prisma.report.findMany({
      where,
      include: { reporter: { select: { fullName: true, phoneNumber: true } } },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      skip: p.skip,
      take: p.limit,
    }),
    prisma.report.count({ where }),
  ]);
  return paginated(data, total, p);
}

// ---------------------------------------------------------------- admin: get report by id

export async function getReportById(reportId: string, condoId: string) {
  const report = await prisma.report.findFirst({
    where: { id: reportId, condoId, deletedAt: null },
    include: {
      reporter: { select: { fullName: true, phoneNumber: true } },
      responses: {
        include: { author: { select: { fullName: true, roles: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!report) throw new AppError(ErrorCode.NOT_FOUND, 404, "Report not found");
  return report;
}

// ---------------------------------------------------------------- admin: update status

export async function updateReportStatus(
  adminId: string,
  adminCondoId: string,
  reportId: string,
  body: UpdateReportStatusBody
) {
  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report || report.deletedAt) throw new AppError(ErrorCode.NOT_FOUND, 404, "Report not found");
  if (report.condoId !== adminCondoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Report not found");

  const updated = await prisma.report.update({
    where: { id: reportId },
    data: {
      status: body.status,
      resolutionNotes: body.resolutionNotes ?? report.resolutionNotes,
      assignedToId: body.assignedToId ?? adminId,
      ...(body.priority ? { priority: body.priority as any } : {}),
      resolvedAt: body.status === "RESOLVED" ? new Date() : report.resolvedAt,
    },
  });

  await prisma.auditLog.create({
    data: {
      condoId: adminCondoId,
      actorId: adminId,
      action: "REPORT_STATUS_UPDATED",
      entityType: "Report",
      entityId: reportId,
      metadata: { from: report.status, to: body.status },
    },
  });

  emitToUser(report.reporterId, "report:updated", {
    id: updated.id,
    status: updated.status,
    title: updated.title,
  });

  return updated;
}

// ---------------------------------------------------------------- admin: assign

export async function assignReport(
  adminId: string,
  condoId: string,
  reportId: string,
  assignedToId: string,
  priority?: string
) {
  const report = await prisma.report.findFirst({ where: { id: reportId, condoId, deletedAt: null } });
  if (!report) throw new AppError(ErrorCode.NOT_FOUND, 404, "Report not found");

  return prisma.report.update({
    where: { id: reportId },
    data: {
      assignedToId,
      ...(priority ? { priority: priority as any } : {}),
      status: "ASSIGNED",
    },
  });
}