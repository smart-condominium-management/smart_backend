import { z } from "zod";
import { Language, PromotionScope, PromotionCategory, PromotionStatus, PromotionPaymentStatus } from "../enums";

export const CreatePromotionBodySchema = z.object({
  scope: z.nativeEnum(PromotionScope).default("PLATFORM"),
  condoId: z.string().uuid().optional(), // Required if scope is CONDO
  businessName: z.string().min(2).max(100),
  contactPerson: z.string().optional(),
  contactPhone: z.string().regex(/^\+251[97]\d{8}$/),
  email: z.string().email().optional(),
  websiteUrl: z.string().url().optional(),
  category: z.nativeEnum(PromotionCategory),
  originalLang: z.nativeEnum(Language),
  title: z.string().min(2).max(120),
  description: z.string().min(10).max(2000),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/),
  expiresAt: z.string().datetime(),
});
export type CreatePromotionBody = z.infer<typeof CreatePromotionBodySchema>;

export const ReviewPromotionBodySchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  rejectionReason: z.string().optional(),
});
export type ReviewPromotionBody = z.infer<typeof ReviewPromotionBodySchema>;