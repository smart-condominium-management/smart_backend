import { z } from "zod";

export const SendMessageBodySchema = z.object({
  content: z.string().min(1).max(2000),
  replyToId: z.string().uuid().optional(),
  lostFoundId: z.string().uuid().optional(), // optional: attach to a lost/found item
});
export type SendMessageBody = z.infer<typeof SendMessageBodySchema>;

export const ChatMessageResponseSchema = z.object({
  id: z.string().uuid(),
  senderId: z.string().uuid(),
  senderName: z.string(),
  content: z.string(),
  replyToId: z.string().uuid().nullable(),
  replyToPreview: z.string().nullable(),      // sender + first 80 chars of the replied-to message
  lostFoundId: z.string().uuid().nullable(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});