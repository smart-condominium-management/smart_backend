import { Router } from "express";
import * as dashboardController from "./dashboard.controller";
import * as resetController from "./reset.controller";
import { requireAuth, requireRoles, requireClientApp, tenantScope } from "../../middleware/auth";

const router = Router();
router.use(requireAuth, requireRoles("CONDO_ADMIN", "SUPER_ADMIN"), requireClientApp("react-web"), tenantScope);

router.get("/", dashboardController.getAdminDashboard);
router.post("/reset-demo", resetController.resetCondoDemo);

export default router;