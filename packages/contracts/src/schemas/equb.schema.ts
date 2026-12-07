import { z } from "zod";
import { Language, EqubStatus, EqubMemberStatus } from "../enums";

export const CreateEqubBodySchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().optional(),
  originalLang: z.nativeEnum(Language),
  contributionAmount: z.string().regex(/^\d+(\.\d{1,2})?$/),
  cycleDays: z.number().int().positive(),
  maxMembers: z.number().int().min(2),
});
export type CreateEqubBody = z.infer<typeof CreateEqubBodySchema>;

export const EqubResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  status: z.nativeEnum(EqubStatus),
  contributionAmount: z.string(),
  cycleDays: z.number(),
  maxMembers: z.number(),
  currentRound: z.number(),
  memberCount: z.number(),
});

export const EqubMemberResponseSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  fullName: z.string(),
  status: z.nativeEnum(EqubMemberStatus),
  hasWon: z.boolean(),
});

export const DrawWinnerResponseSchema = z.object({
  roundNo: z.number(),
  winnerId: z.string().uuid(),
  winnerName: z.string(),
  payoutAmount: z.string(),
  message: z.string(),
});