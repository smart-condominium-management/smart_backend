import { z } from "zod";
import { IddirClaimType, IddirClaimStatus } from "../enums";

export const CreateIddirBodySchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().optional(),
  monthlyContribution: z.string().regex(/^\d+(\.\d{1,2})?$/),
   leaderId: z.string().uuid().optional(),
});
export type CreateIddirBody = z.infer<typeof CreateIddirBodySchema>;

export const CreateClaimBodySchema = z.object({
  type: z.nativeEnum(IddirClaimType),
  reason: z.string().min(5).max(200),
  description: z.string().optional(),
  amountRequested: z.string().regex(/^\d+(\.\d{1,2})?$/),
});
export type CreateClaimBody = z.infer<typeof CreateClaimBodySchema>;

export const ApproveClaimBodySchema = z.object({
  amountApproved: z.string().regex(/^\d+(\.\d{1,2})?$/),
  adminNote: z.string().optional(),
});
export type ApproveClaimBody = z.infer<typeof ApproveClaimBodySchema>;
