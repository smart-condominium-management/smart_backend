import { z } from "zod";
import { Language, LostFoundType, LostFoundCategory, LostFoundStatus } from "../enums";

export const CreateLostFoundBodySchema = z.object({
  type: z.nativeEnum(LostFoundType),
  category: z.nativeEnum(LostFoundCategory),
  originalLang: z.nativeEnum(Language),
  title: z.string().min(2).max(120),
  description: z.string().max(1000).optional(),
  location: z.string().max(200).optional(),
  dateLostFound: z.string().datetime(),
});

export type CreateLostFoundBody = z.infer<typeof CreateLostFoundBodySchema>;

export const UpdateLostFoundStatusBodySchema = z.object({
  status: z.nativeEnum(LostFoundStatus),
});

export type UpdateLostFoundStatusBody = z.infer<typeof UpdateLostFoundStatusBodySchema>;

export const ClaimLostFoundBodySchema = z.object({
  proofNote: z.string().max(500).optional(),
});

export type ClaimLostFoundBody = z.infer<typeof ClaimLostFoundBodySchema>;