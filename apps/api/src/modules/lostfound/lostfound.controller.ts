import type { Request, Response, NextFunction } from "express";
import * as lostFoundService from "./lostfound.service";
import { LostFoundStatus } from "@prisma/client";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await lostFoundService.createItem(req.user!.id, req.scope!.condoId, req.body)); }
  catch (err) { next(err); }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as LostFoundStatus | undefined;
    res.status(200).json(await lostFoundService.listItems(req.scope!.condoId, status));
  } catch (err) { next(err); }
};

export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await lostFoundService.updateItemStatus(req.scope!.condoId, req.params.id, req.body.status)); }
  catch (err) { next(err); }
};