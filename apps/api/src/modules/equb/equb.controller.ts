import type { Request, Response, NextFunction } from "express";
import * as equbService from "./equb.service";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await equbService.createEqub(req.user!.id, req.scope!.condoId, req.body)); }
  catch (err) { next(err); }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await equbService.listEqubs(req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const join = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await equbService.requestJoin(req.params.id, req.user!.id, req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const approveMember = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await equbService.approveJoin(req.user!.id, req.params.id, req.params.memberId, req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const draw = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await equbService.drawWinner(req.user!.id, req.params.id, req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const listJoinRequests = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await equbService.listJoinRequests(req, req.params.id, req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const close = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await equbService.closeEqub(req.user!.id, req.params.id, req.scope!.condoId)); }
  catch (err) { next(err); }
};