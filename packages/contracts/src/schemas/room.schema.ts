import { z } from "zod";
import { Language, RoomModel, RoomListingStatus } from "../enums";

export const CreateRoomBodySchema = z.object({
  model: z.nativeEnum(RoomModel),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/),
  originalLang: z.nativeEnum(Language),
  title: z.string().min(2).max(100),
  description: z.string().max(1000).optional(),
  blockName: z.string().min(1).max(50),
  floorNo: z.number().int().positive(),
  unitNo: z.string().min(1).max(20),
  contactPhone: z.string().regex(/^\+251[97]\d{8}$/),
});
export type CreateRoomBody = z.infer<typeof CreateRoomBodySchema>;

export const UpdateRoomStatusBodySchema = z.object({
  status: z.nativeEnum(RoomListingStatus),
});