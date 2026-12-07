import { z } from "zod";

export const CreateCondoBodySchema = z.object({
  name: z.string().min(2).max(100),
  city: z.string().default("Addis Ababa"),
  subCity: z.string().optional(),
  woreda: z.string().optional(),
  kebele: z.string().optional(),
  address: z.string().min(5),
  treasury: z.object({
    bankName: z.string(),
    accountNumber: z.string(),
    accountName: z.string(),
  }).optional(),
});

export type CreateCondoBody = z.infer<typeof CreateCondoBodySchema>;

export const CreateBlockBodySchema = z.object({
  name: z.string().min(1).max(50),
  floors: z.number().int().positive().optional(),
});

export const CreateUnitBodySchema = z.object({
  blockId: z.string().uuid(),
  floorNo: z.number().int().positive(),
  unitNo: z.string().min(1).max(20),
});