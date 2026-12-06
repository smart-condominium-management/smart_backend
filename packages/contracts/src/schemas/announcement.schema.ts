import { z } from "zod";
import { AnnouncementType, Language, AiStatus } from "../enums";

export const CreateAnnouncementBodySchema = z.object({
  type: z.nativeEnum(AnnouncementType),
  originalLang: z.nativeEnum(Language),
  title: z.string().min(2).max(120),
  body: z.string().min(5).max(5000),
  isPinned: z.boolean().optional().default(false),
  expiresAt: z.string().datetime().nullable().optional(),
});

export type CreateAnnouncementBody = z.infer<typeof CreateAnnouncementBodySchema>;

export const AnnouncementResponseSchema = z.object({
  id: z.string().uuid(),
  type: z.nativeEnum(AnnouncementType),
  isPinned: z.boolean(),
  originalLang: z.nativeEnum(Language),
  title: z.string(),
  body: z.string(),
  language: z.nativeEnum(Language), // The language actually returned (requested or fallback)
  fallbackUsed: z.boolean(),
  availableLanguages: z.array(z.nativeEnum(Language)),
  summary: z.array(z.string()),
  aiStatus: z.nativeEnum(AiStatus),
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
});