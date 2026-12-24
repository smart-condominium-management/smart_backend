import { Router } from "express";
import * as notificationController from "./notification.controller";
import { requireAuth } from "../../middleware/auth";

export const notificationRouter = Router();
notificationRouter.use(requireAuth);

notificationRouter.get("/", notificationController.list);
notificationRouter.get("/unread-count", notificationController.unread);
notificationRouter.post("/:id/read", notificationController.markRead);
notificationRouter.post("/mark-all-read", notificationController.markAllRead);