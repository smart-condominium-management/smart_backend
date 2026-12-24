import { z } from "zod";
import { NotificationType } from "../enums";

export const NotificationResponseSchema = z.object({
  id: z.string().uuid(),
  type: z.nativeEnum(NotificationType),
  payload: z.any(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});