import { Router } from "express";
import * as announcementController from "./announcement.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope, requireClientApp } from "../../middleware/auth";
import { CreateAnnouncementBodySchema } from "@smart-condo/contracts";
import { z } from "zod";

// Preprocessor: uppercase originalLang, accept date-only expiresAt
const CreateAnnouncementBodyWithFix = z.preprocess((data: any) => {
  if (data && typeof data === "object") {
    if (typeof data.originalLang === "string") {
      data.originalLang = data.originalLang.toUpperCase();
    }
    if (typeof data.expiresAt === "string" && data.expiresAt.length === 10) {
      data.expiresAt = data.expiresAt + "T00:00:00.000Z";
    }
  }
  return data;
}, CreateAnnouncementBodySchema);

export const announcementRouter = Router();

announcementRouter.post(
  "/",
  requireAuth,
  requireRoles("CONDO_ADMIN", "SUPER_ADMIN"),
  tenantScope,
  validate(CreateAnnouncementBodyWithFix),
  announcementController.create
);

announcementRouter.post(
  "/preview",
  requireAuth,
  requireRoles("CONDO_ADMIN", "SUPER_ADMIN"),
  tenantScope,
  validate(CreateAnnouncementBodyWithFix),
  announcementController.preview
);

announcementRouter.get(
  "/",
  requireAuth,
  tenantScope,
  announcementController.list
);

announcementRouter.get(
  "/:id/read-stats",
  requireAuth,
  requireRoles("CONDO_ADMIN", "SUPER_ADMIN"),
  tenantScope,
  announcementController.getReadStats
);