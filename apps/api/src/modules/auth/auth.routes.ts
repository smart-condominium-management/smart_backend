import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope } from "../../middleware/auth";
import * as authController from "./auth.controller";
import {
  RegisterBodySchema,
  LoginBodySchema,
  RefreshBodySchema,
  LogoutBodySchema,
  ChangePasswordBodySchema,
  VerifyResidentBodySchema,
} from "@smart-condo/contracts";

const router = Router();

// Public routes (no token required)
router.post("/register", validate(RegisterBodySchema), authController.register);
router.post("/login", validate(LoginBodySchema), authController.login);
router.post("/refresh", validate(RefreshBodySchema), authController.refresh);
router.post("/logout", validate(LogoutBodySchema), authController.logout);

// Authenticated routes
router.get("/me", requireAuth, authController.me);
router.post("/change-password", requireAuth, validate(ChangePasswordBodySchema), authController.changePassword);

// Admin-only routes (mounted at /admin/residents in a separate route file later,
// but for prototype we co-locate here — or you can move to a resident.routes.ts)
// router.post(
//   "/admin/residents/:id/verify",
//   requireAuth,
//   requireRoles("CONDO_ADMIN"),
//   tenantScope,
//   validate(VerifyResidentBodySchema),
//   authController.verifyResident
// );

export default router;