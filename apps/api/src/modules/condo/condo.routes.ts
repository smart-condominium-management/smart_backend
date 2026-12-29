import { Router } from "express";
import * as condoController from "./condo.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope } from "../../middleware/auth";
import { CreateCondoBodySchema, CreateBlockBodySchema, CreateUnitBodySchema } from "@smart-condo/contracts";

// Super Admin routes
export const superAdminRouter = Router();
superAdminRouter.use(requireAuth, requireRoles("SUPER_ADMIN"));
superAdminRouter.post("/condos", validate(CreateCondoBodySchema), condoController.createCondo);
superAdminRouter.get("/condos", condoController.listCondos);

// Condo Admin routes
export const adminPropertyRouter = Router();

const adminAuth = [requireAuth, requireRoles("CONDO_ADMIN", "SUPER_ADMIN"), tenantScope];

adminPropertyRouter.get("/blocks", ...adminAuth, condoController.listBlocks);
adminPropertyRouter.post("/blocks", ...adminAuth, validate(CreateBlockBodySchema), condoController.createBlock);
adminPropertyRouter.get("/units", ...adminAuth, condoController.listUnits);
adminPropertyRouter.post("/units", ...adminAuth, validate(CreateUnitBodySchema), condoController.createUnit);
adminPropertyRouter.get("/residents", ...adminAuth, condoController.listResidents);
adminPropertyRouter.post("/residents/:id/reject", ...adminAuth, condoController.rejectResident);
adminPropertyRouter.post("/residents/:id/suspend", ...adminAuth, condoController.suspendResident);
adminPropertyRouter.post("/residents/:id/remind", ...adminAuth, condoController.sendReminder);
adminPropertyRouter.post("/residents/:id/reset-password", ...adminAuth, condoController.resetResidentPassword);
// Public routes — no auth
export const publicCondoRouter = Router();
publicCondoRouter.get("/public/condos/:code/units", condoController.getPublicCondoUnits);