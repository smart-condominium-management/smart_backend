import { Router } from "express";
import * as reportController from "./report.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope, requireClientApp } from "../../middleware/auth";
import { uploadSingle } from "../../lib/storage";
import {
  CreateReportBodySchema,
  UpdateReportStatusBodySchema,
} from "@smart-condo/contracts";

// ---------------------------------------------------------------- Resident routes
export const residentReportRouter = Router();

const residentAuth = [requireAuth, requireRoles("RESIDENT"), requireClientApp("flutter-resident"), tenantScope];

residentReportRouter.get("/reports/me", ...residentAuth, reportController.listMine);

// Upload endpoint — accepts multipart form-data with optional 'file' field
residentReportRouter.post(
  "/reports",
  ...residentAuth,
  uploadSingle,  // runs Multer BEFORE validate
  // After Multer, multipart text fields are strings; the schema validates them
  validate(CreateReportBodySchema),
  reportController.create
);

// ---------------------------------------------------------------- Admin routes
export const adminReportRouter = Router();

const adminAuth = [requireAuth, requireRoles("CONDO_ADMIN", "SUPER_ADMIN"), requireClientApp("react-web"), tenantScope];

adminReportRouter.get("/reports", ...adminAuth, reportController.listCondo);
adminReportRouter.patch(
  "/reports/:id",
  ...adminAuth,
  validate(UpdateReportStatusBodySchema),
  reportController.updateStatus
);