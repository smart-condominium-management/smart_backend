import { Router } from "express";
import * as lostFoundController from "./lostfound.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, tenantScope } from "../../middleware/auth";
import { CreateLostFoundBodySchema, UpdateLostFoundStatusBodySchema } from "@smart-condo/contracts";

const router = Router();
router.use(requireAuth, tenantScope);

router.get("/", lostFoundController.list);
router.post("/", validate(CreateLostFoundBodySchema), lostFoundController.create);
router.patch("/:id", validate(UpdateLostFoundStatusBodySchema), lostFoundController.updateStatus);

export default router;