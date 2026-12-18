import { Router } from "express";
import * as iddirController from "./iddir.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope, requireClientApp } from "../../middleware/auth";
import { CreateIddirBodySchema, CreateClaimBodySchema, ApproveClaimBodySchema } from "@smart-condo/contracts";

export const iddirRouter = Router();
const residentAuth = [requireAuth, requireRoles("RESIDENT"), requireClientApp("flutter-resident"), tenantScope];

iddirRouter.get("/", ...residentAuth, iddirController.list);
iddirRouter.post("/:id/join", ...residentAuth, iddirController.join);
iddirRouter.post("/:id/claims", ...residentAuth, validate(CreateClaimBodySchema), iddirController.createClaim);

export const adminIddirRouter = Router();
const adminAuth = [requireAuth, requireRoles("CONDO_ADMIN", "SUPER_ADMIN"), requireClientApp("react-web"), tenantScope];

adminIddirRouter.post("/", ...adminAuth, validate(CreateIddirBodySchema), iddirController.create);
adminIddirRouter.get("/", ...adminAuth, iddirController.list);
adminIddirRouter.get("/:id/join-requests", ...adminAuth, iddirController.listJoinRequests);
adminIddirRouter.post("/:id/members/:memberId/approve", ...adminAuth, iddirController.approveMember);
adminIddirRouter.post("/:id/generate-dues", ...adminAuth, iddirController.generateDues);
adminIddirRouter.get("/:id/claims", ...adminAuth, iddirController.listClaims);
adminIddirRouter.post("/:id/claims/:claimId/approve", ...adminAuth, validate(ApproveClaimBodySchema), iddirController.approveClaim);