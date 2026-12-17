import { Router } from "express";
import * as reportController from "./report.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope, requireClientApp } from "../../middleware/auth";
import { uploadSingle } from "../../lib/storage";
import {
  CreateReportBodySchema,
  UpdateReportStatusBodySchema,
} from "@smart-condo/contracts";
import { z } from "zod";

// Wrap the report creation schema so lowercase originalLang works.
// Flutter sometimes sends "en" instead of "EN".
const CreateReportBodyWithLangFix = z.preprocess((data: any) => {
  if (data && typeof data === "object" && typeof data.originalLang === "string") {
    data.originalLang = data.originalLang.toUpperCase();
  }
  return data;
}, CreateReportBodySchema);

// ---------------------------------------------------------------- Resident routes
export const residentReportRouter = Router();

const residentAuth = [requireAuth, requireRoles("RESIDENT"), requireClientApp("flutter-resident"), tenantScope];

residentReportRouter.get("/reports/me", ...residentAuth, reportController.listMine);

// Upload endpoint — accepts multipart form-data with optional 'file' field
residentReportRouter.post(
  "/reports",
  ...residentAuth,
  uploadSingle,  // Multer runs first
  validate(CreateReportBodyWithLangFix),
  reportController.create
);

// ---------------------------------------------------------------- Admin routes
export const adminReportRouter = Router();

const adminAuth = [requireAuth, requireRoles("CONDO_ADMIN", "SUPER_ADMIN"), requireClientApp("react-web"), tenantScope];

adminReportRouter.get("/reports", ...adminAuth, reportController.listCondo);
adminReportRouter.get("/reports/:id", ...adminAuth, reportController.getById);
adminReportRouter.post("/reports/:id/assign", ...adminAuth, reportController.assign);
adminReportRouter.patch(
  "/reports/:id",
  ...adminAuth,
  validate(UpdateReportStatusBodySchema),
  reportController.updateStatus
);