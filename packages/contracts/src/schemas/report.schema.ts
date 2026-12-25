import { z } from "zod";
import { ReportCategory, ReportPriority, ReportStatus, Language, AiStatus } from "../enums";

// ---------------------------------------------------------------- Resident: Submit Report
export const CreateReportBodySchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(5).max(2000),
  originalLang: z.nativeEnum(Language),
  unitId: z.string().uuid().optional(),
});

export type CreateReportBody = z.infer<typeof CreateReportBodySchema>;

// ---------------------------------------------------------------- Response
export const ReportResponseSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  photoUrl: z.string().nullable(),
  originalLang: z.nativeEnum(Language),
  category: z.nativeEnum(ReportCategory),
  priority: z.nativeEnum(ReportPriority),
  status: z.nativeEnum(ReportStatus),
  aiStatus: z.nativeEnum(AiStatus),
  aiCategory: z.nativeEnum(ReportCategory).nullable(),
  aiPriority: z.nativeEnum(ReportPriority).nullable(),
  aiConfidence: z.number().nullable(),
  aiReason: z.string().nullable(),
  aiSuggestion: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// ---------------------------------------------------------------- Admin: Update Status
export const UpdateReportStatusBodySchema = z.object({
  status: z.nativeEnum(ReportStatus),
  resolutionNotes: z.string().max(1000).optional(),
  assignedToId: z.string().uuid().optional(),
  priority: z.nativeEnum(ReportPriority).optional(),
});

export type UpdateReportStatusBody = z.infer<typeof UpdateReportStatusBodySchema>;

// ---------------------------------------------------------------- Admin: List Reports
export const ListReportsQuerySchema = z.object({
  status: z.nativeEnum(ReportStatus).optional(),
  category: z.nativeEnum(ReportCategory).optional(),
});