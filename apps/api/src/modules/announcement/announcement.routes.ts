import { Router } from "express";
import * as announcementController from "./announcement.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope } from "../../middleware/auth";
import { CreateAnnouncementBodySchema } from "@smart-condo/contracts";

export const announcementRouter = Router();

// Admin creates an announcement
announcementRouter.post(
  "/",
  requireAuth,
  requireRoles("CONDO_ADMIN", "SUPER_ADMIN"),
  tenantScope,
  validate(CreateAnnouncementBodySchema),
  announcementController.create
);

// Anyone in the condo can list announcements
announcementRouter.get(
  "/",
  requireAuth,
  tenantScope,
  announcementController.list
);
announcementRouter.post(
  "/preview",
  requireAuth,
  requireRoles("CONDO_ADMIN", "SUPER_ADMIN"),
  tenantScope,
  validate(CreateAnnouncementBodySchema),
  announcementController.preview
);
announcementRouter.get(
  "/:id/read-stats",
  requireAuth,
  requireRoles("CONDO_ADMIN", "SUPER_ADMIN"),
  tenantScope,
  announcementController.getReadStats
);
