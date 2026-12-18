import { Router } from "express";
import * as equbController from "./equb.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope, requireClientApp } from "../../middleware/auth";
import { CreateEqubBodySchema } from "@smart-condo/contracts";

export const equbRouter = Router();

equbRouter.get("/", requireAuth, requireRoles("RESIDENT"), requireClientApp("flutter-resident"), tenantScope, equbController.list);
equbRouter.post("/:id/join-requests", requireAuth, requireRoles("RESIDENT"), requireClientApp("flutter-resident"), tenantScope, equbController.join);

export const adminEqubRouter = Router();
const adminAuth = [requireAuth, requireRoles("CONDO_ADMIN", "SUPER_ADMIN"), requireClientApp("react-web"), tenantScope];

adminEqubRouter.post("/", ...adminAuth, validate(CreateEqubBodySchema), equbController.create);
adminEqubRouter.get("/", ...adminAuth, equbController.list);
adminEqubRouter.get("/:id/join-requests", ...adminAuth, equbController.listJoinRequests);
adminEqubRouter.post("/:id/members/:memberId/approve", ...adminAuth, equbController.approveMember);
adminEqubRouter.post("/:id/draw", ...adminAuth, equbController.draw);
adminEqubRouter.post("/:id/close", ...adminAuth, equbController.close);