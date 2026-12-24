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
export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await lostFoundService.getItemById(req.params.id, req.scope!.condoId));
  } catch (err) { next(err); }
};

export const claim = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(
      await lostFoundService.claimItem(
        req.user!.id,
        req.scope!.condoId,
        req.params.id,
        req.body?.proofNote
      )
    );
  } catch (err) { next(err); }
};

export const verify = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(
      await lostFoundService.verifyClaim(req.user!.id, req.scope!.condoId, req.params.id)
    );
  } catch (err) { next(err); }
};