import { Router } from "express";
import { requireAuth, requireRoles, tenantScope } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { VerifyResidentBodySchema } from "@smart-condo/contracts";
import * as authController from "../auth/auth.controller";

const router = Router();

router.post(
  "/:id/verify",
  requireAuth,
  requireRoles("CONDO_ADMIN"),
  tenantScope,
  validate(VerifyResidentBodySchema),
  authController.verifyResident
);

export default router;