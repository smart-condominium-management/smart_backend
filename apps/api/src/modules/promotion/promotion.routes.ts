import { Router } from "express";
import * as promotionController from "./promotion.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope, requireClientApp } from "../../middleware/auth";
import { CreatePromotionBodySchema, ReviewPromotionBodySchema } from "@smart-condo/contracts";

// Public routes (no auth)
export const publicPromotionRouter = Router();
publicPromotionRouter.get("/", promotionController.listPublic);
publicPromotionRouter.post("/", validate(CreatePromotionBodySchema), promotionController.createPublic);

// Admin routes (CONDO_ADMIN only — scope CONDO)
export const adminPromotionRouter = Router();
adminPromotionRouter.use(
  requireAuth,
  requireRoles("CONDO_ADMIN", "SUPER_ADMIN"),
  requireClientApp("react-web"),
  tenantScope
);
adminPromotionRouter.get("/", promotionController.listAdmin);     // NEW
adminPromotionRouter.post("/", validate(CreatePromotionBodySchema), promotionController.createAdmin);

// Super admin routes
export const superPromotionRouter = Router();
superPromotionRouter.use(requireAuth, requireRoles("SUPER_ADMIN"));
superPromotionRouter.get("/", promotionController.listAll);
superPromotionRouter.post("/:id/review", validate(ReviewPromotionBodySchema), promotionController.review);