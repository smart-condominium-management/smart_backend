import { Router } from "express";
import * as superController from "./super.controller";
import { requireAuth, requireRoles } from "../../middleware/auth";

export const superAdminRouter = Router();
superAdminRouter.use(requireAuth, requireRoles("SUPER_ADMIN"));

// Condos
superAdminRouter.post("/condos", superController.createCondo);
superAdminRouter.get("/condos", superController.listCondos);
superAdminRouter.get("/condos/:id", superController.getCondo);
superAdminRouter.get("/condos/:id/summary", superController.getSummary);
superAdminRouter.post("/condos/:id/admin", superController.assignAdmin);

// Promotions
superAdminRouter.get("/promotions", superController.listPromotions);
superAdminRouter.post("/promotions/:id/mark-paid", superController.markPaid);

// Payments (platform-wide list)
superAdminRouter.get("/payments", superController.listPayments);

// Stats
superAdminRouter.get("/revenue", superController.revenue);
superAdminRouter.get("/dashboard", superController.dashboard);
superAdminRouter.get("/audit-log", superController.auditLog);