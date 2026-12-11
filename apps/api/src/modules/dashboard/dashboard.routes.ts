import { Router } from "express";
import * as dashboardController from "./dashboard.controller";
import { requireAuth, requireRoles, tenantScope } from "../../middleware/auth";

const router = Router();
router.use(requireAuth, requireRoles("CONDO_ADMIN", "SUPER_ADMIN"), tenantScope);
router.get("/", dashboardController.getAdminDashboard);

export default router;