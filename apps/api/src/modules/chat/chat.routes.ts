import { Router } from "express";
import * as chatController from "./chat.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, tenantScope } from "../../middleware/auth";
import { SendMessageBodySchema } from "@smart-condo/contracts";

export const chatRouter = Router();
chatRouter.use(requireAuth, tenantScope);

chatRouter.get("/messages", chatController.list);
chatRouter.post("/messages", validate(SendMessageBodySchema), chatController.send);
chatRouter.delete("/messages/:id", chatController.deleteOne);
chatRouter.get("/online", chatController.online);