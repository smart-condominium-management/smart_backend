import { Router } from "express";
import * as superController from "./super.controller";
import { requireAuth, requireRoles } from "../../middleware/auth";

export const superAdminRouter = Router();
superAdminRouter.use(requireAuth, requireRoles("SUPER_ADMIN"));

superAdminRouter.post("/condos", superController.createCondo);
superAdminRouter.get("/condos", superController.listCondos);
superAdminRouter.get("/condos/:id", superController.getCondo);
superAdminRouter.post("/condos/:id/admin", superController.assignAdmin);

superAdminRouter.get("/promotions", superController.listPromotions);
superAdminRouter.post("/promotions/:id/mark-paid", superController.markPaid);

superAdminRouter.get("/revenue", superController.revenue);
superAdminRouter.get("/dashboard", superController.dashboard);
superAdminRouter.get("/audit-log", superController.auditLog);