import type { Request, Response, NextFunction } from "express";
import * as notificationService from "./notification.service";

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await notificationService.listMyNotifications(req, req.user!.id));
  } catch (err) { next(err); }
};

export const markRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(
      await notificationService.markNotificationRead(req.user!.id, req.params.id)
    );
  } catch (err) { next(err); }
};

export const markAllRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await notificationService.markAllRead(req.user!.id));
  } catch (err) { next(err); }
};

export const unread = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await notificationService.unreadCount(req.user!.id));
  } catch (err) { next(err); }
};