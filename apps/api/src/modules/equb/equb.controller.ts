import type { Request, Response, NextFunction } from "express";
import * as equbService from "./equb.service";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await equbService.createEqub(req.user!.id, req.scope!.condoId, req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await equbService.listEqubs(req.scope!.condoId);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

export const join = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await equbService.requestJoin(req.params.id, req.user!.id, req.scope!.condoId);
    res.status(201).json(result);
  } catch (err) { next(err); }
};

export const approveMember = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await equbService.approveJoin(req.user!.id, req.params.id, req.params.memberId, req.scope!.condoId);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

export const draw = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await equbService.drawWinner(req.user!.id, req.params.id, req.scope!.condoId);
    res.status(200).json(result);
  } catch (err) { next(err); }
};