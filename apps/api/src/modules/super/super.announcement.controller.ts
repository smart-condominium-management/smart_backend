import type { Request, Response, NextFunction } from "express";
import * as svc from "./super.announcement.service";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await svc.createSuperAnnouncement(req.user!.id, req.body)); }
  catch (err) { next(err); }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await svc.listSuperAnnouncements(req)); }
  catch (err) { next(err); }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await svc.updateSuperAnnouncement(req.user!.id, req.params.id, req.body)); }
  catch (err) { next(err); }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await svc.deleteSuperAnnouncement(req.user!.id, req.params.id)); }
  catch (err) { next(err); }
};