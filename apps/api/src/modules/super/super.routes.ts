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

// Per-condo drilldowns (Option B)
superAdminRouter.get("/condos/:id/residents", superController.listCondoResidents);
superAdminRouter.get("/condos/:id/payments", superController.listCondoPayments);
superAdminRouter.get("/condos/:id/equbs", superController.listCondoEqubs);
superAdminRouter.get("/condos/:id/iddirs", superController.listCondoIddirs);
superAdminRouter.get("/condos/:id/reports", superController.listCondoReports);
superAdminRouter.get("/condos/:id/rooms", superController.listCondoRooms);
superAdminRouter.get("/condos/:id/lost-found", superController.listCondoLostFound);

// Promotions
superAdminRouter.get("/promotions", superController.listPromotions);
superAdminRouter.post("/promotions/:id/mark-paid", superController.markPaid);

// Platform-wide payments
superAdminRouter.get("/payments", superController.listPayments);

// User password reset (any user, including other admins)
superAdminRouter.post("/users/:id/reset-password", superController.resetUserPassword);

// Stats
superAdminRouter.get("/revenue", superController.revenue);
superAdminRouter.get("/dashboard", superController.dashboard);
superAdminRouter.get("/audit-log", superController.auditLog);