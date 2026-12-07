import { Router } from "express";
import * as roomController from "./room.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, tenantScope } from "../../middleware/auth";
import { CreateRoomBodySchema, UpdateRoomStatusBodySchema } from "@smart-condo/contracts";

const router = Router();
router.use(requireAuth, tenantScope);

router.get("/", roomController.list);
router.post("/", validate(CreateRoomBodySchema), roomController.create);
router.patch("/:id", validate(UpdateRoomStatusBodySchema), roomController.updateStatus);

export default router;