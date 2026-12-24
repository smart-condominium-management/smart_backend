import { Router } from "express";
import * as lostFoundController from "./lostfound.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, requireClientApp, tenantScope } from "../../middleware/auth";
import {
  CreateLostFoundBodySchema,
  UpdateLostFoundStatusBodySchema,
  ClaimLostFoundBodySchema,
} from "@smart-condo/contracts";

const router = Router();
router.use(requireAuth, tenantScope);

router.get("/", lostFoundController.list);
router.post("/", validate(CreateLostFoundBodySchema), lostFoundController.create);
router.get("/:id", lostFoundController.getById);
router.patch("/:id", validate(UpdateLostFoundStatusBodySchema), lostFoundController.updateStatus);
router.post("/:id/claim", validate(ClaimLostFoundBodySchema), lostFoundController.claim);
router.post(
  "/:id/verify-claim",
  requireRoles("CONDO_ADMIN", "SUPER_ADMIN"),
  requireClientApp("react-web"),
  lostFoundController.verify
);

export default router;