import { Router } from "express";
import * as controller from "./super.announcement.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles } from "../../middleware/auth";
import { CreateAnnouncementBodySchema } from "@smart-condo/contracts";
import { z } from "zod";

// Preprocessor for lowercase lang + date-only expiresAt (same as condo announcements)
const CreateWithFix = z.preprocess((data: any) => {
  if (data && typeof data === "object") {
    if (typeof data.originalLang === "string") data.originalLang = data.originalLang.toUpperCase();
    if (typeof data.expiresAt === "string" && data.expiresAt.length === 10) {
      data.expiresAt = data.expiresAt + "T00:00:00.000Z";
    }
  }
  return data;
}, CreateAnnouncementBodySchema.extend({
  condoId: z.string().uuid().optional(),
}));

export const superAnnouncementRouter = Router();
superAnnouncementRouter.use(requireAuth, requireRoles("SUPER_ADMIN"));

superAnnouncementRouter.post("/", validate(CreateWithFix), controller.create);
superAnnouncementRouter.get("/", controller.list);
superAnnouncementRouter.patch("/:id", validate(CreateAnnouncementBodySchema.partial()), controller.update);
superAnnouncementRouter.delete("/:id", controller.remove);